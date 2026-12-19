"use client";
import { useState } from "react";
import { API, Panel } from "./analytics";
import Icon from "./Icon";

const suggestions = ["What is our total revenue?", "Which product category leads sales?", "Which city generates the most revenue?"];
export default function Analyst() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function ask(value) {
    const q = value.trim();
    if (!q || loading) return;
    setQuestion(""); setError(""); setLoading(true);
    setMessages(prev => [...prev, {question: q}]);
    try {
      const response = await fetch(API + "/analyst/ask", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({question: q})});
      if (!response.ok) throw new Error("Request failed");
      const data = await response.json();
      setMessages(prev => [...prev.slice(0, -1), {question: q, answer: data.answer, source: data.source}]);
    } catch {
      setMessages(prev => prev.slice(0, -1));
      setQuestion(q); setError("The analyst is unavailable. Please try again.");
    } finally { setLoading(false); }
  }
  return <Panel title="RetailIQ Analyst" subtitle="Ask a question about your retail performance." className="analyst-panel" action={<span className="ai-badge"><Icon name="spark" size={14}/> AI assistant</span>}>
    {messages.length > 0 && <div className="chat-history" aria-live="polite">{messages.map((m, i) => <div key={i} className="chat-exchange">
      <div className="chat-question">{m.question}</div>
      <div className="chat-answer"><Icon name="spark" size={17}/><div>
        {m.answer || <span className="analyst-loading"><span className="spinner"/> Analyzing your data…</span>}
        {m.source && <small>{m.source}</small>}</div></div>
    </div>)}</div>}
    {messages.length === 0 && <div className="analyst-welcome"><span className="analyst-symbol"><Icon name="spark" size={23}/></span>
      <div><strong>Ask your retail data</strong><p>Explore revenue, leading categories, cities and sales months.</p></div></div>}
    <form className="chat-form" onSubmit={e => {e.preventDefault(); ask(question);}}>
      <input aria-label="Ask RetailIQ Analyst" placeholder="Ask about revenue, products, cities or sales…" value={question} maxLength={500} onChange={e => setQuestion(e.target.value)} disabled={loading}/>
      <button className="primary-button" type="submit" disabled={loading || !question.trim()}><Icon name="send" size={17}/>{loading ? "Analyzing…" : "Ask analyst"}</button>
    </form>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <div className="suggestions">{suggestions.map(q => <button key={q} disabled={loading} onClick={() => ask(q)}>{q}</button>)}</div>
  </Panel>;
}
