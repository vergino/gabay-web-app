import { buildSystemPrompt } from "./prompt.js";
import { searchLocal, searchWeb } from "./search.js";
import { allReports, getState } from "./store.js";

const MODEL = import.meta.env?.VITE_LLM_MODEL || "glm-5.3-flash:free";
const SEARCH_RE = /^\s*SEARCH:\s*(.+)$/im;

async function call(messages, signal) {
  const timeout = AbortSignal.timeout(20000);
  const res = await fetch("/api/llm/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" }, // Authorization is added by the dev-server proxy
    body: JSON.stringify({ model: MODEL, messages, temperature: 0.3, max_tokens: 400 }),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  if (!text) throw new Error("Empty LLM reply");
  return text;
}

async function runSearch(query, signal) {
  const [local, web] = await Promise.all([
    searchLocal(query, allReports(getState())),
    searchWeb(query, signal),
  ]);
  const lines = [...local.map((l) => `[app data] ${l}`), ...web.map((l) => `[web] ${l}`)];
  return lines.length ? lines.join("\n") : "No results found.";
}

/**
 * history: [{ fromUser, text }] ending with the user's latest message.
 * Returns { text, searched }  (searched = the query the AI searched for, or null).
 * Throws on failure so the caller can fall back to the rule-based assistant.
 */
export async function askLLM(history, signal, onSearch) {
  const base = [
    { role: "system", content: buildSystemPrompt() },
    ...history.slice(-8).map((m) => ({ role: m.fromUser ? "user" : "assistant", content: m.text })),
  ];

  const first = await call(base, signal);
  const m = first.match(SEARCH_RE);
  if (!m) return { text: first, searched: null };

  const query = m[1].trim().slice(0, 100);
  onSearch?.(query);
  const results = await runSearch(query, signal);

  const second = await call([
    ...base,
    { role: "assistant", content: `SEARCH: ${query}` },
    { role: "user", content:
      `Search results for "${query}":\n${results}\n\n` +
      "Answer my last question using these results and the verified route data. Say briefly if the info came from the web. Do not search again." },
  ], signal);

  const text = second.replace(SEARCH_RE, "").trim();
  if (!text) throw new Error("Empty answer after search");
  return { text, searched: query };
}
