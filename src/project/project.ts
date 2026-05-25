import { composeHarnessConfig } from "../plugins/compose";
import {
  HarnessError,
  type ArtifactStore,
  type AuditLogWriter,
  type CommandId,
  type CommandSpec,
  type EventDefinition,
  type GuardId,
  type GuidanceResolver,
  type HarnessConfig,
  type HarnessPlugin,
  type HarnessServices,
  type SnapshotPolicy,
  type SnapshotRepository,
  type StateId,
  type TransitionGuard,
  type TransitionRule,
  type WorkflowDefinition
} from "../protocol";
import type { HarnessModule } from "./module";

export interface HarnessProjectDefinition<TSnapshot = unknown> {
  name: string;
  cwd: string;
  snapshotRepository: SnapshotRepository<TSnapshot>;
  snapshotPolicy: SnapshotPolicy<TSnapshot>;
  services: HarnessServices;
  auditLog?: AuditLogWriter;
  artifacts?: ArtifactStore;
  modules: HarnessModule<TSnapshot>[];
  plugins?: HarnessPlugin<TSnapshot>[];
}

export function defineHarnessProject<TSnapshot>(definition: HarnessProjectDefinition<TSnapshot>): HarnessConfig<TSnapshot> {
  const states: StateId[] = [];
  const events: EventDefinition[] = [];
  const transitions: TransitionRule<TSnapshot>[] = [];
  const guards: Record<GuardId, TransitionGuard<TSnapshot>> = {};
  const commands: Record<CommandId, CommandSpec<TSnapshot>> = {};
  const guidanceResolvers: GuidanceResolver<TSnapshot>[] = [];
  const moduleIds = new Set<string>();

  for (const module of definition.modules) {
    if (moduleIds.has(module.id)) {
      throw new HarnessError("DUPLICATE_MODULE", `Duplicate Harness module '${module.id}'.`);
    }
    moduleIds.add(module.id);

    pushUnique(states, module.states ?? []);
    pushUniqueEvents(events, module.events ?? []);
    transitions.push(...(module.transitions ?? []));
    mergeNamedContributions(guards, module.guards ?? {}, "guard", module.id);
    mergeNamedContributions(commands, module.commands ?? {}, "command", module.id);
    if (module.guidance) guidanceResolvers.push(module.guidance);
  }

  const workflow: WorkflowDefinition<TSnapshot> = {
    states,
    ...(events.length > 0 ? { events } : {}),
    transitions,
    ...(Object.keys(guards).length > 0 ? { guards } : {}),
    ...(guidanceResolvers.length > 0 ? { guidance: composeGuidance(guidanceResolvers) } : {})
  };

  return composeHarnessConfig(
    {
      name: definition.name,
      cwd: definition.cwd,
      workflow,
      commands,
      snapshotRepository: definition.snapshotRepository,
      snapshotPolicy: definition.snapshotPolicy,
      services: definition.services,
      auditLog: definition.auditLog,
      artifacts: definition.artifacts
    },
    definition.plugins ?? []
  );
}

function pushUnique(target: string[], values: string[]): void {
  for (const value of values) {
    if (!target.includes(value)) target.push(value);
  }
}

function pushUniqueEvents(target: EventDefinition[], values: EventDefinition[]): void {
  const seen = new Set(target.map((event) => event.id));
  for (const value of values) {
    if (seen.has(value.id)) continue;
    seen.add(value.id);
    target.push(value);
  }
}

function mergeNamedContributions<TValue>(
  target: Record<string, TValue>,
  values: Record<string, TValue>,
  label: string,
  moduleId: string
): void {
  for (const [id, value] of Object.entries(values)) {
    if (target[id]) {
      throw new HarnessError(`DUPLICATE_MODULE_${label.toUpperCase()}`, `Module '${moduleId}' duplicates ${label} '${id}'.`);
    }
    target[id] = value;
  }
}

function composeGuidance<TSnapshot>(resolvers: GuidanceResolver<TSnapshot>[]): GuidanceResolver<TSnapshot> {
  return (context) => {
    const guidance: CommandId[] = [];
    for (const resolver of resolvers) {
      pushUnique(guidance, resolver(context));
    }
    return guidance;
  };
}
