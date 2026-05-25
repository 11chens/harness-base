import {
  HarnessError,
  type CommandSpec,
  type EventId,
  type StateId,
  type StateChange,
  type WorkflowDefinition
} from "../protocol";

export function assertWorkflowShape<TSnapshot>(
  workflow: WorkflowDefinition<TSnapshot>,
  commands: Record<string, CommandSpec<TSnapshot>>
): void {
  assertUnique(workflow.states, "state");
  assertUnique(Object.keys(commands), "command");
  if (workflow.events) assertUnique(workflow.events.map((event) => event.id), "event");
}

export interface ResolveStateChangeInput<TSnapshot> {
  workflow: WorkflowDefinition<TSnapshot>;
  snapshot: TSnapshot;
  currentState: StateId;
  event: EventId;
  data: Record<string, unknown>;
}

export async function resolveStateChange<TSnapshot>(input: ResolveStateChangeInput<TSnapshot>): Promise<StateChange> {
  const { workflow, snapshot, currentState, event, data } = input;
  const rule = workflow.transitions.find((item) => item.event === event && item.from.includes(currentState));
  if (!rule) {
    throw new HarnessError("STATE_CHANGE_NOT_ALLOWED", `Event '${event}' is not allowed from state '${currentState}'.`, {
      event,
      state: currentState
    });
  }

  for (const guardId of rule.guards ?? []) {
    const guard = workflow.guards?.[guardId];
    if (!guard) throw new HarnessError("UNKNOWN_GUARD", `Unknown transition guard '${guardId}'.`);
    await guard({ event, currentState, snapshot, data });
  }

  const toState = typeof rule.to === "function" ? rule.to({ event, currentState, snapshot, data }) : rule.to;
  return { event, fromState: currentState, toState };
}

export function resolveGuidance<TSnapshot>(
  workflow: WorkflowDefinition<TSnapshot>,
  state: StateId,
  snapshot: TSnapshot,
  data: Record<string, unknown>
): string[] {
  return workflow.guidance?.({ state, snapshot, data }) ?? [];
}

export function describeWorkflow<TSnapshot>(workflow: WorkflowDefinition<TSnapshot>): string[] {
  return workflow.transitions.map((rule) => {
    const target = typeof rule.to === "string" ? rule.to : "(dynamic)";
    return `${rule.from.join("|")} --${rule.event}--> ${target}`;
  });
}

function assertUnique(values: string[], label: string): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) throw new HarnessError("DUPLICATE_ID", `Duplicate ${label} '${value}'.`);
    seen.add(value);
  }
}
