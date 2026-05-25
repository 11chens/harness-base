# Ticket Project Harness Example

This is a tiny project-specific harness built on the simplified base runtime.

The example follows the same consumer-facing shape recommended by the base template:

```text
ticket-project/
  harness.config.ts       compose the project harness
  ticket.ts               ticket-domain snapshot model
  modules/                business capability modules
  plugins/                project/plugin hooks
  snapshot-policy.ts      snapshot state and projection rules
  snapshot-repository.ts  snapshot persistence for this example
  run.ts                  executable demo
```

Run it with:

```powershell
npx tsx scripts/harness-base/examples/ticket-project/run.ts
```

It demonstrates:

- project-owned workflow states and transitions
- command handlers that return events
- a plugin that hooks into `beforeCommand` and `recordResult`
- transient snapshot and audit stubs from `harness-base`

How it maps to the base architecture:

- `protocol` is consumed through imports from `../../src/index`; the project implements those contracts instead of redefining them.
- `runtime` stays inside the base package; the project only calls `createHarnessRunner(...)` from `run.ts`.
- `project` is consumed by `harness.config.ts` through `defineHarnessProject(...)`.
- `modules/ticket.ts` contributes the ticket states, events, transitions, guards, commands, and guidance.
- `plugins/console-audit.ts` is a cross-cutting hook plugin.
- `snapshot-policy.ts` owns snapshot state extraction and projection.
- `snapshot-repository.ts` uses `testing/stubs.ts` because this is a demo; a real project would replace it with a persistent repository.
