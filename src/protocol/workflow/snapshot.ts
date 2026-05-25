import type { CommandId, MaybePromise, StateId } from "../primitives";
import type { CommandOutcome } from "./command";
import type { StateChange } from "./state";

export interface SnapshotUpdate<TSnapshot = unknown> {
  snapshot: TSnapshot;
  stateChange: StateChange;
  outcome: CommandOutcome<TSnapshot>;
  guidance: CommandId[];
}

export interface SnapshotRepository<TSnapshot = unknown> {
  load(): MaybePromise<TSnapshot | null>;
  save(snapshot: TSnapshot): MaybePromise<void>;
}

export interface SnapshotPolicy<TSnapshot = unknown> {
  getState(snapshot: TSnapshot): StateId;
  project(update: SnapshotUpdate<TSnapshot>): TSnapshot;
}
