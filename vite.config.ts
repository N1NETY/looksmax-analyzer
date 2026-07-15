import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
  // GitHub Pages serves the app at /<repo-name>/ — keep in sync with the repo.
  base: command === "build" ? "/looksmax-analyzer/" : "/",
  plugins: [react()],
}));
