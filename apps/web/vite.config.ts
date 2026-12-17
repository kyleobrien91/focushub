import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const sharedSrc = fileURLToPath(new URL("../../shared/src", import.meta.url));
const webSrc = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  root: ".",
  publicDir: "public",
  build: {
    outDir: "dist",
    sourcemap: true,
    minify: "esbuild",
    rollupOptions: { input: { main: "index.html" } }
  },
  server: { port: 5173, proxy: { "/api": "http://localhost:8787" } },
  resolve: {
    alias: [
      { find: /^@focushub\/shared\/types$/, replacement: `${sharedSrc}/types/index.ts` },
      { find: /^@focushub\/shared\/validation$/, replacement: `${sharedSrc}/validation/index.ts` },
      { find: /^@focushub\/shared\/constants$/, replacement: `${sharedSrc}/constants/index.ts` },
      { find: /^@focushub\/shared$/, replacement: `${sharedSrc}/index.ts` },
      { find: /^@\/(.*)$/, replacement: `${webSrc}/$1` }
    ]
  }
});