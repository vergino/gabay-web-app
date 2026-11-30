import { useEffect, useRef, useState } from "react";
import { greeting, respond } from "../lib/ai.js";
import { askLLM } from "../lib/llm.js";

export default function AiChatScreen() {
  const [msgs, setMsgs] = useState(() => [{ id: 0, fromUser: false, text: greeting() }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(null); // query being searched, or null
  const endRef = useRef(null);
  const abortRef = useRef(null);
  const nextId = useRef(1);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy, searching]);
  useEffect(() => () => abortRef.current?.abort(), []); // cancel in-flight request on unmount

  const send = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || busy) return;

    const history = [...msgs, { id: nextId.current++, fromUser: true, text: q }];
    setMsgs(history);
    setInput("");
    setBusy(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let reply;
    try {
      reply = await askLLM(history.slice(1), ctrl.signal, setSearching); // slice(1): skip local greeting
    } catch {
      if (ctrl.signal.aborted) return; // unmounted
      reply = { text: respond(q), searched: null }; // offline / bad key / rate limit -> built-in rules
    }
    setSearching(null);
    setMsgs((m) => [...m, { id: nextId.current++, fromUser: false, ...reply }]);
    setBusy(false);
  };

  return (
    <div className="chat">
      <div className="msgs">
        {msgs.map((m) => (
          <div key={m.id} className={"bubble-row " + (m.fromUser ? "user" : "bot")}>
            <div className="bubble">
              {m.text}
              {m.searched && <div className="src">Searched: {m.searched}</div>}
            </div>
          </div>
        ))}
        {busy && (
          <div className="bubble-row bot">
            <div className="bubble muted">{searching ? `Naghahanap: ${searching}…` : "Gabay AI is typing…"}</div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form className="composer" onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Magtanong... / Ask..." />
        <button className="btn small" type="submit" disabled={busy} aria-label="Send">Send</button>
      </form>
    </div>
  );
}
