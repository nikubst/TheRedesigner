export type AppVariant = 'fa' | 'en';

export interface AppVariantConfig {
  variant: AppVariant;
  isRTL: boolean;
  appName: string;
  bundleId: string;
  dbName: string;
}

const VARIANT_CONFIGS: Record<AppVariant, AppVariantConfig> = {
  fa: {
    variant: 'fa',
    isRTL: true,
    appName: 'بازطراحی قدم‌ها',
    bundleId: 'com.redesigning.fa',
    dbName: 'redesigning_fa.db',
  },
  en: {
    variant: 'en',
    isRTL: false,
    appName: 'Redesigning Steps',
    bundleId: 'com.redesigning.en',
    dbName: 'redesigning_en.db',
  },
};

export function resolveAppVariant(raw?: string | null): AppVariant {
  return raw === 'en' ? 'en' : 'fa';
}

export function getAppVariantConfig(override?: AppVariant): AppVariantConfig {
  if (override) {
    return VARIANT_CONFIGS[override];
  }
  const envVariant =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_APP_VARIANT ?? process.env.APP_VARIANT
      : undefined;
  return VARIANT_CONFIGS[resolveAppVariant(envVariant)];
}
