import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hefge.sensitivitylab',
  appName: 'HEFGE Sensitivity Lab',
  webDir: 'public',
  backgroundColor: '#04070F',
  server: {
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: true
  }
};

export default config;
