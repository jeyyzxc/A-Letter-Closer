import { initTheme } from "./components/theme";
import { loadData } from "./api/client";

initTheme();

// Support direct permanent time-capsule & shared path URLs (/l/<token>) cleanly
const directMatch = location.pathname.match(/^\/l\/([a-f0-9]{64})\/?$/i);
if (directMatch) {
  history.replaceState(null, "", "/#read/" + directMatch[1].toLowerCase());
}

// The first request can run while the browser downloads and parses React.
// Only reuse it for the exact route it was requested for.
const path = location.hash === "#how" ? "" : location.hash.slice(1);
const initial = loadData(path).then(
  (value) => ({ value }),
  (error) => ({ error }),
);
import("./main.jsx").then(({ mount }) => mount({ path, initial }));
