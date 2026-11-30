// Run: npm test  (plain Node, no deps) — verifies the NLU + data layer.
import { runAiTest, classify, respond, nearestStops } from "./ai.js";
import { findDest, findRoutes, destinations } from "../data/network.js";
import { searchLocal } from "./search.js";
import { seedReports } from "../data/seed.js";
import { buildSystemPrompt } from "./prompt.js";

const res = runAiTest();
const ok = res.filter((r) => r.pass).length;
console.log(`Intent accuracy: ${ok}/${res.length}`);
res.filter((r) => !r.pass).forEach((r) => console.log("  FAIL:", r.q));

const checks = [
  ["'which route' is not a greeting", classify("which route to cubao") === "ROUTE"],
  ["'smart' does not resolve to SM", findDest("smart phone") === null],
  ["SM Valenzuela resolves correctly", findDest("SM VAL")?.id === "sm-val"],
  ["Puregold Jr resolves correctly", findDest("Puregold Jr")?.id === "puregold-jr"],
  ["four local quick places exist", destinations.length === 4],
  ["legacy fare routes are not fabricated", findRoutes("Cubao").length === 0],
  ["nearest place is calculated from OLFU", nearestStops()[0].stop.id === "sm-val"],
  ["search finds local place by partial name", searchLocal("South", seedReports).some((l) => l.includes("South Supermarket"))],
  ["search finds community report", searchLocal("baha terminal", seedReports).some((l) => l.includes("Community report"))],
  ["search does not invent route data", searchLocal("cubao", seedReports).every((l) => !l.startsWith("Route to"))],
  ["search ignores filler-only query", searchLocal("the sa ng", seedReports).length === 0],
  ["prompt avoids inventing transit details", buildSystemPrompt().includes("does not verify jeepney or bus routes")],
];
checks.forEach(([n, p]) => console.log(p ? "ok  " : "FAIL", n));
console.log("\n" + respond("paano pumunta sa SM VAL"));
console.log(respond("magkano pamasahe to Puregold Jr"));
console.log(respond("pinakamalapit na stop"));
process.exit(ok === res.length && checks.every(([, p]) => p) ? 0 : 1);
