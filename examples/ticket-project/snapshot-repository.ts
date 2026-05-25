import { createTransientSnapshotRepository } from "../../src/testing/stubs";
import type { TicketSnapshot } from "./ticket";

const initialTicketSnapshot: TicketSnapshot = {
  state: "draft",
  title: "Demo ticket",
  reviewer: null,
  availableCommands: []
};

export const ticketSnapshotRepository = createTransientSnapshotRepository<TicketSnapshot>(initialTicketSnapshot);
