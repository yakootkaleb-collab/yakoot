import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yakoot.store',
  appName: 'YAKOOT STORE',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      backgroundColor: '#111111',
      showSpinner: false
    },
    StatusBar: {
      backgroundColor: '#111111',
      style: 'DARK'
    }
  }
};

export default config;
