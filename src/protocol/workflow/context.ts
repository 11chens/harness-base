import type { CommandId, StateId } from "../primitives";
import type { HarnessServices } from "../integration/services";
import type { StateChange } from "./state";
import type { CommandOutcome } from "./command";

export interface RunContext<TSnapshot = unknown> {
  projectName: string;
  cwd: string;
  command: CommandId;
  args: string[];
  state: StateId;
  snapshot: TSnapshot;
  services: HarnessServices;
  metadata: Record<string, unknown>;
}

export interface RecordResultContext<TSnapshot = unknown> extends RunContext<TSnapshot> {
  outcome: CommandOutcome<TSnapshot>;
  stateChange: StateChange;
  guidance: CommandId[];
  nextSnapshot: TSnapshot;
  data: Record<string, unknown>;
}
