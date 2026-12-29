// Reloads the page when a newer build is live. The iPhone Home Screen app can keep showing a
// cached copy after a deploy; this checks /version.json on open and whenever the app comes back.
declare const __BUILD__: string;
export function watchForUpdates() {
  if (import.meta.env.DEV) return;
  const check = async () => {
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: "no-store" });
      const { build } = await r.json();
      if (!build || build === __BUILD__ || location.hash.includes("access_token")) return;
      // Reload once per new build, so a cached page can't cause a reload loop.
      if (sessionStorage.getItem("reloadedFor") === build) return;
      sessionStorage.setItem("reloadedFor", build);
      location.reload();
    } catch { /* offline: keep going */ }
  };
  check();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
}
