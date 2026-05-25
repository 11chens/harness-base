import type { HarnessPlugin } from "../../../src/index";
import type { TicketSnapshot } from "../ticket";

export function consoleAuditPlugin(): HarnessPlugin<TicketSnapshot> {
  return {
    id: "console-audit",
    beforeCommand: [
      ({ command, state, services }) => {
        services.logger.info(`Before Command: ${command} from ${state}`);
      }
    ],
    recordResult: [
      ({ outcome, stateChange, services }) => {
        services.logger.info(`Record Result: ${outcome.event} moved ${stateChange.fromState} -> ${stateChange.toState}`);
      }
    ]
  };
}
