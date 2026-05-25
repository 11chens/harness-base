import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type {
  ArtifactStore,
  AuditLogWriter,
  FileSystemService,
  GitService,
  HarnessServices,
  LoggerService,
  ShellService,
  ClockService,
  SnapshotRepository
} from "../protocol";

export function createNodeServices(cwd = process.cwd()): HarnessServices {
  return {
    fs: nodeFileSystemService(cwd),
    git: gitCliService(cwd),
    shell: nodeShellService(cwd),
    clock: systemClockService(),
    logger: consoleLoggerService()
  };
}

export function nodeFileSystemService(cwd = process.cwd()): FileSystemService {
  const resolve = (filePath: string) => path.isAbsolute(filePath) ? filePath : path.join(cwd, filePath);
  return {
    exists(filePath) {
      return existsSync(resolve(filePath));
    },
    readText(filePath) {
      return readFileSync(resolve(filePath), "utf8");
    },
    writeText(filePath, content) {
      const absolute = resolve(filePath);
      mkdirSync(path.dirname(absolute), { recursive: true });
      writeFileSync(absolute, content);
    },
    appendText(filePath, content) {
      const absolute = resolve(filePath);
      mkdirSync(path.dirname(absolute), { recursive: true });
      appendFileSync(absolute, content);
    },
    ensureDir(dirPath) {
      mkdirSync(resolve(dirPath), { recursive: true });
    },
    readJson<T>(filePath: string) {
      return JSON.parse(readFileSync(resolve(filePath), "utf8")) as T;
    },
    writeJson(filePath, value) {
      const absolute = resolve(filePath);
      mkdirSync(path.dirname(absolute), { recursive: true });
      writeFileSync(absolute, `${JSON.stringify(value, null, 2)}\n`);
    }
  };
}

export function gitCliService(cwd = process.cwd()): GitService {
  const git = (args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const run = (args: string[]) => {
    const result = spawnSync("git", args, { cwd, encoding: "utf8", stdio: "inherit" });
    return { exitCode: result.status ?? 1 };
  };

  return {
    currentBranch() {
      return git(["branch", "--show-current"]);
    },
    latestCommit() {
      try {
        return git(["log", "-1", "--oneline"]);
      } catch {
        return "(no commits)";
      }
    },
    worktreeStatus() {
      try {
        return git(["status", "--short"]);
      } catch {
        return "";
      }
    },
    branchExists(name) {
      try {
        git(["show-ref", "--quiet", `refs/heads/${name}`]);
        return true;
      } catch {
        return false;
      }
    },
    switchBranch(name) {
      return run(["switch", name]);
    },
    createAndSwitchBranch(name) {
      return run(["switch", "-c", name]);
    },
    configGet(name) {
      try {
        return git(["config", "--get", name]);
      } catch {
        return "";
      }
    },
    configSet(name, value) {
      execFileSync("git", ["config", name, value], { cwd, stdio: "inherit" });
    }
  };
}

export function nodeShellService(cwd = process.cwd()): ShellService {
  return {
    run(command) {
      const result = spawnSync(command, { cwd, shell: true, stdio: "inherit" });
      return { exitCode: result.status ?? 1 };
    }
  };
}

export function systemClockService(): ClockService {
  return {
    nowIso() {
      return new Date().toISOString();
    }
  };
}

export function consoleLoggerService(): LoggerService {
  return {
    info(message) {
      console.log(message);
    },
    warn(message) {
      console.warn(message);
    },
    error(message) {
      console.error(message);
    }
  };
}

export function jsonSnapshotRepository<TSnapshot>(
  fs: FileSystemService,
  filePath: string
): SnapshotRepository<TSnapshot> {
  return {
    load() {
      if (!fs.exists(filePath)) return null;
      return fs.readJson<TSnapshot>(filePath);
    },
    save(snapshot) {
      fs.writeJson(filePath, snapshot);
    }
  };
}

export function createJsonlAuditLogWriter(fs: FileSystemService, filePath: string): AuditLogWriter {
  return {
    append(entry) {
      fs.appendText(filePath, `${JSON.stringify(entry)}\n`);
    }
  };
}

export function fileArtifactStore(fs: FileSystemService): ArtifactStore {
  return {
    write(request) {
      if (!request.path) return null;
      fs.writeText(request.path, request.content);
      return request.path;
    }
  };
}
