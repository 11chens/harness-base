# Harness Project Template

Create a project-specific `harness/` directory with this shape:

```text
harness/
  harness.config.ts
  snapshot-policy.ts
  snapshot-repository.ts
  modules/
  plugins/
  providers/
  artifacts/
```

The base runtime owns four stages: Before Command, Run Command, Transition State, and Record Result.
The project owns snapshot persistence, snapshot projection policy, business modules, project providers, artifacts, and optional cross-cutting plugins.

Define business behavior through modules:

```ts
export const exampleModule = defineHarnessModule({
  id: "example",
  states: ["draft", "done"],
  events: [{ id: "completed" }],
  transitions: [{ event: "completed", from: ["draft"], to: "done" }],
  commands: {
    complete: {
      startsIn: ["draft"],
      run: () => ({ event: "completed" })
    }
  }
});
```

Then compose the project:

```ts
export default defineHarnessProject({
  name: "example",
  cwd: process.cwd(),
  snapshotRepository,
  snapshotPolicy,
  services,
  modules: [exampleModule],
  plugins: []
});
```

Base layout:

```text
src/
  protocol/
    workflow/     command, context, snapshot, state transition contracts
    output/       audit and artifact contracts
    integration/  service and plugin contracts
    harness.ts    top-level runtime config contract
  runtime/        runner and FSM execution logic
  project/        project and module composition
  plugins/        plugin composition
  adapters/       real environment adapters
  testing/        transient stubs for examples and tests
```

Use `snapshot-repository.ts` for load/save behavior.
Use `snapshot-policy.ts` for current-state extraction and next-snapshot projection.
Use `adapters` when a real fs/git/shell/snapshot/audit implementation is needed.
Use `testing` for transient examples and tests.
Use `modules` for business workflow and commands.
Use `plugins` for cross-cutting hooks or service overrides without changing modules or the runner.
