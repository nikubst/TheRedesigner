import type { ExpoConfig } from 'expo/config';

type AppVariant = 'fa' | 'en';

const variant: AppVariant = process.env.APP_VARIANT === 'en' ? 'en' : 'fa';
const isPersian = variant === 'fa';

const config: ExpoConfig = {
  name: isPersian ? 'بازطراحی قدم‌ها' : 'Redesigning Steps',
  slug: isPersian ? 'redesigning-fa' : 'redesigning-en',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: isPersian ? 'com.redesigning.fa' : 'com.redesigning.en',
  },
  android: {
    package: isPersian ? 'com.redesigning.fa' : 'com.redesigning.en',
  },
  extra: {
    appVariant: variant,
    isRTL: isPersian,
    dbName: isPersian ? 'redesigning_fa.db' : 'redesigning_en.db',
    supportsRTL: isPersian,
  },
  plugins: [
    [
      'expo-notifications',
      {
        color: '#2F6F5E',
      },
    ],
  ],
};

export default config;
