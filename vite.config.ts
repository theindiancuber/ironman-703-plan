import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// BASE: "/ironman-703-plan/" for GitHub Pages; "./" for the offline demo build.
export default defineConfig({
  base: process.env.BASE ?? "/ironman-703-plan/",
  plugins: [react(), tailwindcss()],
});
