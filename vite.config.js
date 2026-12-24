import { defineConfig } from "vite";
import "dotenv/config";
export default defineConfig({
  root: "client",
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    proxy: { "/api": "http://localhost:" + (process.env.PORT || 3000) },
  },
});
