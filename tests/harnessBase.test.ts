import { describe, expect, it } from "vitest";
import {
  createHarnessRunner,
  defineHarnessModule,
  defineHarnessProject,
  type HarnessConfig,
  type HarnessModule,
  type HarnessPlugin,
  type SnapshotPolicy,
  type SnapshotRepository
} from "../src/index";
import {
  createStubServices,
  createTransientArtifactStore,
  createTransientAuditLogWriter,
  createTransientSnapshotRepository
} from "../src/testing/stubs";

interface DemoSnapshot {
  state: string;
  availableCommands: string[];
  metadata: Record<string, unknown>;
}

type DemoSnapshotRepository = SnapshotRepository<DemoSnapshot> & { current(): DemoSnapshot | null };

const snapshotPolicy: SnapshotPolicy<DemoSnapshot> = {
  getState(snapshot) {
    return snapshot.state;
  },
  project({ snapshot, stateChange, outcome, guidance }) {
    return {
      ...snapshot,
      ...outcome.patch,
      state: stateChange.toState,
      availableCommands: guidance
    };
  }
};

describe("generic Harness base runner", () => {
  it("runs an arbitrary project workflow without feature-specific assumptions", async () => {
    const snapshotRepository = createTransientSnapshotRepository<DemoSnapshot>({ state: "draft", availableCommands: [], metadata: {} });
    const auditLogWriter = createTransientAuditLogWriter();
    const artifacts = createTransientArtifactStore();
    const runner = createHarnessRunner(config(snapshotRepository, auditLogWriter, artifacts));

    const output = await runner.run({ command: "sign", args: [] });

    expect(output).toMatchObject({ event: "artifact_signed", fromState: "draft", toState: "signed" });
    expect(snapshotRepository.current()).toMatchObject({ state: "signed", availableCommands: ["publish"] });
    expect(auditLogWriter.entries()).toHaveLength(1);
    expect(auditLogWriter.entries()[0]).toMatchObject({ event: "artifact_signed", command: "sign", fromState: "draft", toState: "signed" });
    expect(artifacts.records().map((item) => `${item.kind}:${item.path ?? "(transient)"}`)).toEqual(["signature:signature.txt"]);
  });

  it("rejects invalid command start states before the handler runs", async () => {
    let handlerRan = false;
    const snapshotRepository = createTransientSnapshotRepository<DemoSnapshot>({ state: "signed", availableCommands: [], metadata: {} });
    const auditLogWriter = createTransientAuditLogWriter();
    const runner = createHarnessRunner(config(snapshotRepository, auditLogWriter, undefined, () => {
      handlerRan = true;
    }));

    await expect(runner.run({ command: "sign", args: [] })).rejects.toThrow(/not allowed/);
    expect(handlerRan).toBe(false);
    expect(auditLogWriter.entries()).toHaveLength(0);
  });

  it("runs beforeCommand hooks before command handlers", async () => {
    let handlerRan = false;
    const snapshotRepository = createTransientSnapshotRepository<DemoSnapshot>({ state: "draft", availableCommands: [], metadata: {} });
    const runner = createHarnessRunner({
      ...config(snapshotRepository, createTransientAuditLogWriter(), undefined, () => {
        handlerRan = true;
      }),
      hooks: {
        beforeCommand: [
          () => {
            throw new Error("blocked");
          }
        ]
      }
    });

    await expect(runner.run({ command: "sign", args: [] })).rejects.toThrow(/blocked/);
    expect(handlerRan).toBe(false);
  });

  it("runs command record effects after state change and before saving audit", async () => {
    const snapshotRepository = createTransientSnapshotRepository<DemoSnapshot>({ state: "draft", availableCommands: [], metadata: {} });
    const auditLogWriter = createTransientAuditLogWriter();
    const recordedStates: string[] = [];
    const runner = createHarnessRunner(config(snapshotRepository, auditLogWriter, undefined, undefined, recordedStates));

    await runner.run({ command: "sign", args: [] });

    expect(recordedStates).toEqual(["signed"]);
    expect(auditLogWriter.entries()).toHaveLength(1);
  });
});

describe("Harness project modules", () => {
  it("composes multiple modules into a runnable Harness config", async () => {
    const snapshotRepository = createTransientSnapshotRepository<DemoSnapshot>({ state: "draft", availableCommands: [], metadata: {} });
    const project = defineHarnessProject<DemoSnapshot>({
      name: "module-demo",
      cwd: process.cwd(),
      snapshotRepository,
      snapshotPolicy,
      services: createStubServices(),
      modules: [
        defineHarnessModule<DemoSnapshot>({
          id: "signing",
          states: ["draft", "signed"],
          events: [{ id: "artifact_signed" }],
          transitions: [{ event: "artifact_signed", from: ["draft"], to: "signed" }],
          commands: {
            sign: {
              startsIn: ["draft"],
              run: () => ({ event: "artifact_signed" })
            }
          }
        }),
        defineHarnessModule<DemoSnapshot>({
          id: "publishing",
          states: ["signed", "published"],
          events: [{ id: "artifact_published" }],
          transitions: [{ event: "artifact_published", from: ["signed"], to: "published" }],
          commands: {
            publish: {
              startsIn: ["signed"],
              run: () => ({ event: "artifact_published" })
            }
          },
          guidance: ({ state }) => (state === "signed" ? ["publish"] : [])
        })
      ]
    });

    const output = await createHarnessRunner(project).run({ command: "sign", args: [] });

    expect(project.workflow.states).toEqual(["draft", "signed", "published"]);
    expect(Object.keys(project.commands)).toEqual(["sign", "publish"]);
    expect(output).toMatchObject({ event: "artifact_signed", fromState: "draft", toState: "signed", guidance: ["publish"] });
  });

  it("rejects duplicate command ids across modules", () => {
    expect(() => projectFromModules([commandModule("one", "sign"), commandModule("two", "sign")])).toThrow(/duplicates command 'sign'/);
  });

  it("rejects duplicate guard ids across modules", () => {
    const one = defineHarnessModule<DemoSnapshot>({
      id: "one",
      guards: {
        ready: () => {}
      }
    });
    const two = defineHarnessModule<DemoSnapshot>({
      id: "two",
      guards: {
        ready: () => {}
      }
    });

    expect(() => projectFromModules([one, two])).toThrow(/duplicates guard 'ready'/);
  });

  it("merges guidance in module order and removes duplicates", () => {
    const project = projectFromModules([
      defineHarnessModule<DemoSnapshot>({
        id: "first",
        guidance: () => ["verify", "handoff"]
      }),
      defineHarnessModule<DemoSnapshot>({
        id: "second",
        guidance: () => ["handoff", "pass"]
      })
    ]);

    expect(project.workflow.guidance?.({ state: "work", snapshot: { state: "work", availableCommands: [], metadata: {} }, data: {} })).toEqual([
      "verify",
      "handoff",
      "pass"
    ]);
  });

  it("applies cross-cutting plugins without module-level workflow changes", async () => {
    const messages: string[] = [];
    const plugin: HarnessPlugin<DemoSnapshot> = {
      id: "logger-plugin",
      services: {
        logger: {
          info(message) {
            messages.push(message);
          },
          warn(message) {
            messages.push(message);
          },
          error(message) {
            messages.push(message);
          }
        }
      },
      beforeCommand: [
        ({ services }) => {
          services.logger.info("before");
        }
      ],
      recordResult: [
        ({ services, stateChange }) => {
          services.logger.info(stateChange.toState);
        }
      ]
    };
    const project = projectFromModules([commandModule("signing", "sign")], [plugin]);

    await createHarnessRunner(project).run({ command: "sign", args: [] });

    expect(messages).toEqual(["before", "signed"]);
  });
});

function config(
  snapshotRepository: DemoSnapshotRepository,
  auditLogWriter: ReturnType<typeof createTransientAuditLogWriter>,
  artifacts = createTransientArtifactStore(),
  onHandlerRun: () => void = () => {},
  recordedStates: string[] = []
): HarnessConfig<DemoSnapshot> {
  return {
    name: "release-demo",
    cwd: process.cwd(),
    workflow: {
      states: ["draft", "signed", "published"],
      events: [{ id: "artifact_signed" }, { id: "artifact_published" }],
      transitions: [{ event: "artifact_signed", from: ["draft"], to: "signed" }],
      guidance: ({ state }) => (state === "signed" ? ["publish"] : [])
    },
    commands: {
      sign: {
        startsIn: ["draft"],
        run() {
          onHandlerRun();
          return {
            event: "artifact_signed",
            artifacts: [{ kind: "signature", path: "signature.txt", content: "signed" }],
            recordEffects: [
              ({ stateChange }) => {
                recordedStates.push(stateChange.toState);
              }
            ]
          };
        }
      }
    },
    snapshotRepository,
    snapshotPolicy,
    auditLog: auditLogWriter,
    artifacts,
    services: createStubServices()
  };
}

function projectFromModules(
  modules: HarnessModule<DemoSnapshot>[],
  plugins: HarnessPlugin<DemoSnapshot>[] = []
): HarnessConfig<DemoSnapshot> {
  const snapshotRepository = createTransientSnapshotRepository<DemoSnapshot>({ state: "draft", availableCommands: [], metadata: {} });
  return defineHarnessProject({
    name: "module-demo",
    cwd: process.cwd(),
    snapshotRepository,
    snapshotPolicy,
    services: createStubServices(),
    modules,
    plugins
  });
}

function commandModule(id: string, command: string): HarnessModule<DemoSnapshot> {
  return defineHarnessModule<DemoSnapshot>({
    id,
    states: ["draft", "signed"],
    events: [{ id: "artifact_signed" }],
    transitions: [{ event: "artifact_signed", from: ["draft"], to: "signed" }],
    commands: {
      [command]: {
        startsIn: ["draft"],
        run: () => ({ event: "artifact_signed" })
      }
    }
  });
}
