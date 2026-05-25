import type { ArtifactStore, AuditLogWriter } from "./output";
import type { BeforeCommandHook, CommandSpec, RecordResultHook, SnapshotPolicy, SnapshotRepository, WorkflowDefinition } from "./workflow";
import type { CommandId } from "./primitives";
import type { HarnessServices } from "./integration";

export interface HarnessHooks<TSnapshot = unknown> {
  beforeCommand?: BeforeCommandHook<TSnapshot>[];
  recordResult?: RecordResultHook<TSnapshot>[];
}

export interface HarnessConfig<TSnapshot = unknown> {
  name: string;
  cwd: string;
  workflow: WorkflowDefinition<TSnapshot>;
  commands: Record<CommandId, CommandSpec<TSnapshot>>;
  snapshotRepository: SnapshotRepository<TSnapshot>;
  snapshotPolicy: SnapshotPolicy<TSnapshot>;
  services: HarnessServices;
  auditLog?: AuditLogWriter;
  artifacts?: ArtifactStore;
  hooks?: HarnessHooks<TSnapshot>;
}
