export interface FileSystemService {
  exists(path: string): boolean;
  readText(path: string): string;
  writeText(path: string, content: string): void;
  appendText(path: string, content: string): void;
  ensureDir(path: string): void;
  readJson<T>(path: string): T;
  writeJson(path: string, value: unknown): void;
}

export interface GitService {
  currentBranch(): string;
  latestCommit(): string;
  worktreeStatus(): string;
  branchExists(name: string): boolean;
  switchBranch(name: string): { exitCode: number };
  createAndSwitchBranch(name: string): { exitCode: number };
  configGet(name: string): string;
  configSet(name: string, value: string): void;
}

export interface ShellService {
  run(command: string): { exitCode: number };
}

export interface ClockService {
  nowIso(): string;
}

export interface LoggerService {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export interface HarnessServices {
  fs: FileSystemService;
  git: GitService;
  shell: ShellService;
  clock: ClockService;
  logger: LoggerService;
}
