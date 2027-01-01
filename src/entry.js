import { initTheme } from "./components/theme";
import { loadData, parseHashRoute } from "./api/client";
import { consumeCalendarSource } from "./utils/calendarReminder";

initTheme();

// Support direct permanent time-capsule & shared path URLs (/l/<token>) cleanly
const directMatch = location.pathname.match(/^\/l\/([a-f0-9]{64})\/?$/i);
if (directMatch) {
  const suffix = location.search || "";
  history.replaceState(
    null,
    "",
    "/#read/" + directMatch[1].toLowerCase() + suffix,
  );
}

// Detect ?src=cal (in hash query or search), persist anti-duplicate flag, and tidy URL bar
consumeCalendarSource();

// The first request can run while the browser downloads and parses React.
// Only reuse it for the exact route it was requested for.
const parsed = parseHashRoute(location.hash);
const path = parsed.cleanPath === "how" ? "" : parsed.cleanPath;
const initial = loadData(path).then(
  (value) => ({ value }),
  (error) => ({ error }),
);
import("./main.jsx").then(({ mount }) => mount({ path, initial }));
