import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic layer over app.json. The only thing it changes is `extra.demoMode`, which can be forced
 * from the environment (EAS build profile `env`, or a shell): SHEMA_DEMO_MODE=false turns the demo
 * accounts / "Reset data demo" off for production. Unset = keep the value from app.json.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const flag = process.env.SHEMA_DEMO_MODE?.trim().toLowerCase();
  const fromEnv = flag === 'false' || flag === '0' ? false : flag === 'true' || flag === '1' ? true : undefined;
  const base = (config.extra ?? {}) as Record<string, unknown>;
  return {
    ...config,
    name: config.name ?? 'Shema',
    slug: config.slug ?? 'shema-caregroup',
    extra: { ...base, demoMode: fromEnv ?? base.demoMode ?? false },
  };
};
