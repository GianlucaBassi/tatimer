import type { CapacitorConfig } from '@capacitor/cli'

// The name shown on Fire TV comes from the brand: `npm run brand` sets it.
const config: CapacitorConfig = {
  appId: 'app.tatimer',
  appName: 'Tatimer',
  webDir: 'dist',
  android: {
    backgroundColor: '#0e1013'
  }
}

export default config
