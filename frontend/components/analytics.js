"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";

export const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
export const number = value => Number(value ?? 0).toLocaleString("en-US");
export const currency = value => `R$ ${Number(value ?? 0).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
export const compactMoney = value => `R$ ${Number(value).toLocaleString("en-US", {notation: "compact", maximumFractionDigits: 1})}`;
export const name = value => String(value || "").replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase()).replace(/^Sao Paulo$/, "São Paulo");
export const month = (value, short = false) => {
  if (!value) return "—";
  const [year, m] = value.split("-").map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString("en-US", {month: short ? "short" : "long", year: "numeric"});
};
export function useApi(path) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(API + path, {signal: controller.signal})
      .then(response => { if (!response.ok) throw new Error("Request failed"); return response.json(); })
      .then(data => setResult({path, data}))
      .catch(error => { if (error.name !== "AbortError") setResult({path, error: true}); });
    return () => controller.abort();
  }, [path]);
  return result?.path === path ? result : {loading: true};
}
export function PageHeader({ eyebrow, title, description, action }) {
  return <header className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</header>;
}
export function Panel({ title, subtitle, action, children, className = "" }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}
export function Kpis({ items, loading, error }) {
  return <div className="kpi-grid">{items.map(({label, value, icon, note}) => <article className="kpi-card" key={label}>
    <span className="kpi-icon"><Icon name={icon} size={20}/></span>
    <div className="kpi-label">{label}</div>
    <div className="kpi-value">{loading ? <span className="skeleton"/> : error ? "—" : value}</div>
    {note && <div className="kpi-note">{note}</div>}
  </article>)}</div>;
}
export function State({ loading, error, empty, children }) {
  if (loading) return <div className="state" role="status"><span className="spinner"/> Loading analytics…</div>;
  if (error) return <div className="state error" role="alert">Unable to load analytics. Check the API connection and refresh the page.</div>;
  if (empty) return <div className="state">No data available for this selection.</div>;
  return children;
}
export function Insight({ icon = "spark", label, title, value, children }) {
  return <article className="insight"><span className="insight-icon"><Icon name={icon} size={18}/></span><div><div className="insight-label">{label}</div><h3>{title || "—"}</h3>{value && <strong>{value}</strong>}{children && <p>{children}</p>}</div></article>;
}
