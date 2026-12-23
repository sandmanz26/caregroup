import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Base Expo config; API URL is injected via EXPO_PUBLIC_API_URL (see .env.example). */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Shema',
  slug: config.slug ?? 'shema-caregroup',
});
