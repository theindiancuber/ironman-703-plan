import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { START, WEEKS, day } from "./src/lib/plan";
import { addDays } from "./src/lib/dates";

// Publishes the whole plan as /plan.json so other tools (the Garmin sync in
// tools/garmin) read the exact same sessions as the app.
function planJson(): Plugin {
  return {
    name: "plan-json",
    apply: "build",
    generateBundle() {
      const days = [];
      for (let i = 0; i < WEEKS * 7; i++) {
        const date = addDays(START, i), d = day(date);
        if (d.ss.length) days.push({ date, week: d.w, phase: d.ph, sessions: d.ss });
      }
      this.emitFile({ type: "asset", fileName: "plan.json", source: JSON.stringify({ version: 1, start: START, weeks: WEEKS, days }) });
    },
  };
}

// BASE: "/ironman-703-plan/" for GitHub Pages; "./" for the offline demo build.
export default defineConfig({
  base: process.env.BASE ?? "/ironman-703-plan/",
  plugins: [react(), tailwindcss(), planJson()],
});
