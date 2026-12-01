import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  base: "./", // relative paths, so the build also works under a sub-folder such as GitHub Pages
  build: { outDir: "../dist", emptyOutDir: true },
  server: { port: 5173, strictPort: true },
});
