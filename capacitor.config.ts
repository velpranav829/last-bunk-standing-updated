import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.lastbunkstanding.game",
  appName: "Last Bunk Standing",
  webDir: "mobile-dist",
  backgroundColor: "#1b1330",
  ios: {
    contentInset: "automatic",
  },
  android: {
    backgroundColor: "#1b1330",
  },
};

export default config;
