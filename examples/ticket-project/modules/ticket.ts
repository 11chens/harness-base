import { defineHarnessModule } from "../../../src/index";
import type { TicketSnapshot } from "../ticket";

export const ticketModule = defineHarnessModule<TicketSnapshot>({
  id: "ticket",
  states: ["draft", "review", "done"],
  events: [{ id: "ticket_submitted" }, { id: "ticket_approved" }],
  transitions: [
    { event: "ticket_submitted", from: ["draft"], to: "review" },
    { event: "ticket_approved", from: ["review"], to: "done", guards: ["hasReviewer"] }
  ],
  guards: {
    hasReviewer({ snapshot }) {
      if (!snapshot.reviewer) throw new Error("A reviewer is required before approval.");
    }
  },
  commands: {
    submit: {
      startsIn: ["draft"],
      run({ args }) {
        return {
          event: "ticket_submitted",
          data: { title: args.join(" ") || "Untitled ticket" },
          patch: {
            reviewer: "lead"
          }
        };
      }
    },
    approve: {
      startsIn: ["review"],
      run() {
        return {
          event: "ticket_approved",
          data: { approved: true },
          recordEffects: [
            ({ services, nextSnapshot }) => {
              services.logger.info(`Ticket '${nextSnapshot.title}' reached ${nextSnapshot.state}.`);
            }
          ]
        };
      }
    }
  },
  guidance({ state }) {
    switch (state) {
      case "draft":
        return ["submit"];
      case "review":
        return ["approve"];
      default:
        return [];
    }
  }
});
