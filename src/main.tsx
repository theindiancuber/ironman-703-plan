import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { applyTheme, savedTheme } from "./pages/Me";
import { watchForUpdates } from "./lib/update";

applyTheme(savedTheme());
watchForUpdates();
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => applyTheme(savedTheme()));
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
