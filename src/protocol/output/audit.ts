import type { CommandId, EventId, MaybePromise, StateId } from "../primitives";

export interface AuditLogEntry {
  event: EventId;
  command: CommandId;
  fromState: StateId;
  toState: StateId;
  timestamp: string;
  data: Record<string, unknown>;
}

export interface AuditLogWriter {
  append(entry: AuditLogEntry): MaybePromise<void>;
}
