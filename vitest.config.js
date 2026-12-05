// Tests run the source directly, without build.js: give the build-time
// constants the values a ZHA Bindings Manager build would have.
import { defineConfig } from "vitest/config";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  define: {
    __CARD_VERSION__: JSON.stringify(pkg.version),
  },
});
