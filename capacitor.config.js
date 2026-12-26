// Capacitor config - JS version (no TypeScript needed)
/** @type {import('@capacitor/cli').CapacitorConfig} */
const config = {
  appId: 'com.hefge.sensitivitylab',
  appName: 'HEFGE Sensitivity Lab',
  webDir: 'public',
  backgroundColor: '#04070F',
  server: {
    androidScheme: 'https',
    iosScheme: 'https'
  },
  ios: {
    contentInset: 'automatic'
  },
  android: {
    allowMixedContent: true
  }
};

module.exports = config;
