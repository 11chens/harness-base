import type { HarnessConfig, HarnessPlugin } from "../protocol";

export function composeHarnessConfig<TSnapshot>(
  config: HarnessConfig<TSnapshot>,
  plugins: HarnessPlugin<TSnapshot>[] = []
): HarnessConfig<TSnapshot> {
  const beforeCommand = [...(config.hooks?.beforeCommand ?? [])];
  const recordResult = [...(config.hooks?.recordResult ?? [])];
  const services = { ...config.services };

  for (const plugin of plugins) {
    beforeCommand.push(...(plugin.beforeCommand ?? []));
    recordResult.push(...(plugin.recordResult ?? []));
    Object.assign(services, plugin.services ?? {});
  }

  return {
    ...config,
    services,
    hooks: {
      beforeCommand,
      recordResult
    }
  };
}
