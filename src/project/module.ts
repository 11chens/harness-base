import type {
  CommandId,
  CommandSpec,
  EventDefinition,
  GuardId,
  GuidanceResolver,
  StateId,
  TransitionGuard,
  TransitionRule
} from "../protocol";

export interface HarnessModule<TSnapshot = unknown> {
  id: string;
  states?: StateId[];
  events?: EventDefinition[];
  transitions?: TransitionRule<TSnapshot>[];
  guards?: Record<GuardId, TransitionGuard<TSnapshot>>;
  commands?: Record<CommandId, CommandSpec<TSnapshot>>;
  guidance?: GuidanceResolver<TSnapshot>;
}

export function defineHarnessModule<TSnapshot>(module: HarnessModule<TSnapshot>): HarnessModule<TSnapshot> {
  return module;
}
