import type { CommandId, EventId, GuardId, MaybePromise, StateId } from "../primitives";

export interface EventDefinition {
  id: EventId;
  description?: string;
}

export interface StateChange {
  event: EventId;
  fromState: StateId;
  toState: StateId;
}

export interface StateChangeContext<TSnapshot = unknown> {
  event: EventId;
  currentState: StateId;
  snapshot: TSnapshot;
  data: Record<string, unknown>;
}

export interface GuardContext<TSnapshot = unknown> extends StateChangeContext<TSnapshot> {}

export type TransitionGuard<TSnapshot = unknown> = (context: GuardContext<TSnapshot>) => MaybePromise<void>;
export type Guard<TSnapshot = unknown> = TransitionGuard<TSnapshot>;

export interface TransitionRule<TSnapshot = unknown> {
  event: EventId;
  from: StateId[];
  to: StateId | ((context: StateChangeContext<TSnapshot>) => StateId);
  guards?: GuardId[];
  description?: string;
}

export interface GuidanceContext<TSnapshot = unknown> {
  state: StateId;
  snapshot: TSnapshot;
  data: Record<string, unknown>;
}

export type GuidanceResolver<TSnapshot = unknown> = (context: GuidanceContext<TSnapshot>) => CommandId[];
export type NextCommandResolver<TSnapshot = unknown> = GuidanceResolver<TSnapshot>;

export interface WorkflowDefinition<TSnapshot = unknown> {
  states: StateId[];
  events?: EventDefinition[];
  transitions: TransitionRule<TSnapshot>[];
  guards?: Record<GuardId, TransitionGuard<TSnapshot>>;
  guidance?: GuidanceResolver<TSnapshot>;
}
