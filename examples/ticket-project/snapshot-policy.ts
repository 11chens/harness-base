import type { SnapshotPolicy } from "../../src/index";
import type { TicketSnapshot } from "./ticket";

export const ticketSnapshotPolicy: SnapshotPolicy<TicketSnapshot> = {
  getState(snapshot) {
    return snapshot.state;
  },
  project({ snapshot, stateChange, outcome, guidance }) {
    return {
      ...snapshot,
      ...outcome.patch,
      state: stateChange.toState as TicketSnapshot["state"],
      availableCommands: guidance
    };
  }
};
