import { assertWorkflowShape, resolveGuidance, resolveStateChange } from "./fsm";
import {
  HarnessError,
  toHarnessError,
  type CommandSpec,
  type HarnessConfig,
  type RecordResultContext,
  type RunnerInput,
  type RunnerOutput,
  type RunContext
} from "../protocol";

export function createHarnessRunner<TSnapshot>(config: HarnessConfig<TSnapshot>) {
  assertWorkflowShape(config.workflow, config.commands);

  return {
    async run(input: RunnerInput): Promise<RunnerOutput<TSnapshot>> {
      const prepared = await beforeCommand(config, input);
      const outcome = await runCommand(prepared.commandSpec, prepared.context);
      const data = outcome.data ?? {};
      const stateChange = await resolveStateChange({
        workflow: config.workflow,
        snapshot: prepared.context.snapshot,
        currentState: prepared.context.state,
        event: outcome.event,
        data
      });

      const guidance = resolveGuidance(config.workflow, stateChange.toState, prepared.context.snapshot, data);
      const nextSnapshot = config.snapshotPolicy.project({
        snapshot: prepared.context.snapshot,
        stateChange,
        outcome,
        guidance
      });

      await recordResult(config, {
        ...prepared.context,
        outcome,
        stateChange,
        guidance,
        nextSnapshot,
        data
      });

      return {
        snapshot: nextSnapshot,
        event: outcome.event,
        fromState: stateChange.fromState,
        toState: stateChange.toState,
        guidance
      };
    }
  };
}

export async function runWorkflowCli<TSnapshot>(
  config: HarnessConfig<TSnapshot>,
  argv = process.argv.slice(2)
): Promise<void> {
  const [command, ...args] = argv;
  if (!command) throw new Error("Missing Harness command.");

  try {
    const output = await createHarnessRunner(config).run({ command, args });
    config.services.logger.info(`Harness event ${output.event}: ${output.fromState} -> ${output.toState}`);
  } catch (error) {
    const harnessError = toHarnessError(error);
    config.services.logger.error(`ERROR: ${harnessError.message}`);
    process.exit(1);
  }
}

async function beforeCommand<TSnapshot>(
  config: HarnessConfig<TSnapshot>,
  input: RunnerInput
): Promise<{ commandSpec: CommandSpec<TSnapshot>; context: RunContext<TSnapshot> }> {
  const snapshot = await config.snapshotRepository.load();
  if (!snapshot) throw new HarnessError("MISSING_SNAPSHOT", "Harness snapshot is missing.");

  const commandSpec = config.commands[input.command];
  if (!commandSpec) throw new HarnessError("UNKNOWN_COMMAND", `Unknown Harness command '${input.command}'.`);

  const state = config.snapshotPolicy.getState(snapshot);
  if (commandSpec.startsIn && commandSpec.startsIn.length > 0 && !commandSpec.startsIn.includes(state)) {
    throw new HarnessError("COMMAND_NOT_ALLOWED", `Command '${input.command}' is not allowed from state '${state}'.`, {
      command: input.command,
      state,
      allowed: commandSpec.startsIn
    });
  }

  const context: RunContext<TSnapshot> = {
    projectName: config.name,
    cwd: config.cwd,
    command: input.command,
    args: input.args,
    state,
    snapshot,
    services: config.services,
    metadata: input.metadata ?? {}
  };

  for (const hook of config.hooks?.beforeCommand ?? []) await hook(context);
  return { commandSpec, context };
}

async function runCommand<TSnapshot>(commandSpec: CommandSpec<TSnapshot>, context: RunContext<TSnapshot>) {
  const outcome = await commandSpec.run(context);
  if (!outcome?.event) throw new HarnessError("MISSING_EVENT", `Command '${context.command}' did not return an event.`);
  return outcome;
}

async function recordResult<TSnapshot>(
  config: HarnessConfig<TSnapshot>,
  context: RecordResultContext<TSnapshot>
): Promise<void> {
  for (const artifact of context.outcome.artifacts ?? []) {
    await config.artifacts?.write(artifact);
  }

  for (const effect of context.outcome.recordEffects ?? []) await effect(context);
  for (const hook of config.hooks?.recordResult ?? []) await hook(context);

  await config.snapshotRepository.save(context.nextSnapshot);
  await config.auditLog?.append({
    event: context.outcome.event,
    command: context.command,
    fromState: context.stateChange.fromState,
    toState: context.stateChange.toState,
    timestamp: config.services.clock.nowIso(),
    data: context.data
  });
}
