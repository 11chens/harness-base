# Harness Base

Composable TypeScript harness runtime and project/module framework.

The core split is:

- `protocol/`: contracts for commands, workflow, snapshot, output, services, and harness config.
- `runtime/`: runner and finite-state-machine execution.
- `project/`: `defineHarnessProject(...)` and `defineHarnessModule(...)` composition.
- `adapters/`: real runtime adapters such as Node fs/git/shell implementations.
- `testing/`: transient repositories, writers, and stub services for tests and examples.

## Project Shape

New projects should grow from the base project/module API:

```ts
export const project = defineHarnessProject({
  name: "example",
  cwd: process.cwd(),
  snapshotRepository,
  snapshotPolicy,
  services,
  modules: [exampleModule],
  plugins: []
});
```

Use modules for business workflow and commands. Use plugins for cross-cutting hooks and service overrides.

## Snapshot Responsibilities

Snapshot persistence and state projection are intentionally separate:

- `SnapshotRepository`: load and save snapshots.
- `SnapshotPolicy`: read the current state from a snapshot and project the next snapshot after a command.

## Commands

```powershell
npm run check
npm test
npm run example:ticket
```
