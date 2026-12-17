import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.suikatsu.game',
  appName: 'Suikatsu',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
