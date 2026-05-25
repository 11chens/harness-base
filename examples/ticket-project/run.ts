import { createHarnessRunner } from "../../src/index";
import { ticketAuditLogWriter, ticketHarnessConfig } from "./harness.config";
import { ticketSnapshotRepository } from "./snapshot-repository";

const runner = createHarnessRunner(ticketHarnessConfig);

await runner.run({ command: "submit", args: ["Database backup request"] });
await runner.run({ command: "approve", args: [] });

console.log(
  JSON.stringify(
    {
      snapshot: ticketSnapshotRepository.current(),
      auditLog: ticketAuditLogWriter.entries()
    },
    null,
    2
  )
);
