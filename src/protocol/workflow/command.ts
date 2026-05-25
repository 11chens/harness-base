import type { ArtifactWriteRequest } from "../output/artifact";
import type { CommandId, EventId, MaybePromise, StateId } from "../primitives";
import type { RecordResultContext, RunContext } from "./context";

export interface CommandDefinition {
  id: CommandId;
  description?: string;
  startsIn?: StateId[];
}

export type BeforeCommandHook<TSnapshot = unknown> = (context: RunContext<TSnapshot>) => MaybePromise<void>;
export type RecordResultHook<TSnapshot = unknown> = (context: RecordResultContext<TSnapshot>) => MaybePromise<void>;

export interface CommandOutcome<TSnapshot = unknown> {
  event: EventId;
  data?: Record<string, unknown>;
  patch?: Partial<TSnapshot>;
  artifacts?: ArtifactWriteRequest[];
  recordEffects?: RecordResultHook<TSnapshot>[];
}

export interface CommandSpec<TSnapshot = unknown> {
  id?: CommandId;
  description?: string;
  startsIn?: StateId[];
  run(context: RunContext<TSnapshot>): MaybePromise<CommandOutcome<TSnapshot>>;
}

export type CommandHandler<TSnapshot = unknown> = CommandSpec<TSnapshot>;

export interface RunnerInput {
  command: CommandId;
  args: string[];
  metadata?: Record<string, unknown>;
}

export interface RunnerOutput<TSnapshot = unknown> {
  snapshot: TSnapshot;
  event: EventId;
  fromState: StateId;
  toState: StateId;
  guidance: CommandId[];
}
