import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  appName: "todaylangquiz",
  permissions: [],
  navigationBar: {
    theme: "dark",
    transparentBackground: true,
  },
  webBundleDir: "dist",
});
