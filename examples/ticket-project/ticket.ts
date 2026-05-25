export interface TicketSnapshot {
  state: "draft" | "review" | "done";
  title: string;
  reviewer: string | null;
  availableCommands: string[];
}
