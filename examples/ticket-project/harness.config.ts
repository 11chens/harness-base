import { defineHarnessProject } from "../../src/index";
import { createStubServices, createTransientAuditLogWriter } from "../../src/testing/stubs";
import { ticketModule } from "./modules/ticket";
import { consoleAuditPlugin } from "./plugins/console-audit";
import { ticketSnapshotPolicy } from "./snapshot-policy";
import { ticketSnapshotRepository } from "./snapshot-repository";
import type { TicketSnapshot } from "./ticket";

export const ticketAuditLogWriter = createTransientAuditLogWriter();

export const ticketHarnessConfig = defineHarnessProject<TicketSnapshot>({
  name: "ticket-project",
  cwd: process.cwd(),
  snapshotRepository: ticketSnapshotRepository,
  snapshotPolicy: ticketSnapshotPolicy,
  auditLog: ticketAuditLogWriter,
  services: createStubServices(),
  modules: [ticketModule],
  plugins: [consoleAuditPlugin()]
});
