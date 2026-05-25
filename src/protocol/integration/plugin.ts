import type { BeforeCommandHook, RecordResultHook } from "../workflow/command";
import type { HarnessServices } from "./services";

export interface HarnessPlugin<TSnapshot = unknown> {
  id: string;
  beforeCommand?: BeforeCommandHook<TSnapshot>[];
  recordResult?: RecordResultHook<TSnapshot>[];
  services?: Partial<HarnessServices>;
}
