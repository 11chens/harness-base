import { consoleLoggerService, systemClockService } from "../adapters/node";
import type {
  ArtifactStore,
  AuditLogEntry,
  AuditLogWriter,
  FileSystemService,
  GitService,
  HarnessServices,
  SnapshotRepository,
  ShellService,
} from "../protocol";

export function createTransientSnapshotRepository<TSnapshot>(
  initial: TSnapshot | null
): SnapshotRepository<TSnapshot> & { current(): TSnapshot | null } {
  let snapshot = initial;
  return {
    load() {
      return snapshot;
    },
    save(next) {
      snapshot = next;
    },
    current() {
      return snapshot;
    }
  };
}

export function createTransientAuditLogWriter(): AuditLogWriter & { entries(): AuditLogEntry[] } {
  const items: AuditLogEntry[] = [];
  return {
    append(entry) {
      items.push(entry);
    },
    entries() {
      return [...items];
    }
  };
}

export function createTransientArtifactStore(): ArtifactStore & { records(): Array<{ kind: string; path: string | null; content: string }> } {
  const items: Array<{ kind: string; path: string | null; content: string }> = [];
  return {
    write(request) {
      items.push({ kind: request.kind, path: request.path ?? null, content: request.content });
      return request.path ?? null;
    },
    records() {
      return [...items];
    }
  };
}

export function createStubServices(partial: Partial<HarnessServices> = {}): HarnessServices {
  return {
    fs: partial.fs ?? createStubFileSystemService(),
    git: partial.git ?? createStubGitService(),
    shell: partial.shell ?? createStubShellService(),
    clock: partial.clock ?? systemClockService(),
    logger: partial.logger ?? consoleLoggerService()
  };
}

export function createStubFileSystemService(): FileSystemService {
  const files = new Map<string, string>();
  return {
    exists(filePath) {
      return files.has(filePath);
    },
    readText(filePath) {
      return files.get(filePath) ?? "";
    },
    writeText(filePath, content) {
      files.set(filePath, content);
    },
    appendText(filePath, content) {
      files.set(filePath, `${files.get(filePath) ?? ""}${content}`);
    },
    ensureDir() {},
    readJson<T>(filePath: string) {
      return JSON.parse(files.get(filePath) ?? "null") as T;
    },
    writeJson(filePath, value) {
      files.set(filePath, `${JSON.stringify(value, null, 2)}\n`);
    }
  };
}

export function createStubGitService(branch = "main"): GitService {
  let current = branch;
  return {
    currentBranch() {
      return current;
    },
    latestCommit() {
      return "(stub commit)";
    },
    worktreeStatus() {
      return "";
    },
    branchExists() {
      return true;
    },
    switchBranch(name) {
      current = name;
      return { exitCode: 0 };
    },
    createAndSwitchBranch(name) {
      current = name;
      return { exitCode: 0 };
    },
    configGet() {
      return "";
    },
    configSet() {}
  };
}

export function createStubShellService(exitCode = 0): ShellService & { commands(): string[] } {
  const commands: string[] = [];
  return {
    run(command) {
      commands.push(command);
      return { exitCode };
    },
    commands() {
      return [...commands];
    }
  };
}
