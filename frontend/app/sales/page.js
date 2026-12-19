"use client";
import { useState } from "react";
import { useApi, PageHeader, Panel, Kpis, State, Insight, currency, number, month } from "../../components/analytics";
import { TrendChart } from "../../components/Charts";

export default function Sales() {
  const [start, setStart] = useState(""), [end, setEnd] = useState("");
  const query = new URLSearchParams();
  if (start) query.set("start_date", start);
  if (end) query.set("end_date", end);
  const result = useApi("/analytics/sales-trend" + (query.size ? "?" + query : ""));
  const rows = result.data || [];
  const revenue = rows.reduce((s, r) => s + r.monthly_sales, 0);
  const orders = rows.reduce((s, r) => s + r.total_orders, 0);
  const best = rows.reduce((a, b) => !a || b.monthly_sales > a.monthly_sales ? b : a, null);
  return <>
    <PageHeader eyebrow="Revenue analysis" title="Sales analytics" description="Explore monthly revenue and order activity across a selected period."/>
    <Panel title="Date range" subtitle="Filter by order purchase date. Both dates are inclusive." className="filter-panel">
      <div className="date-filters">
        <label>Start date<input type="date" value={start} max={end || undefined} onChange={e => setStart(e.target.value)}/></label>
        <label>End date<input type="date" value={end} min={start || undefined} onChange={e => setEnd(e.target.value)}/></label>
        <button className="secondary-button" onClick={() => {setStart(""); setEnd("");}}>Reset range</button>
      </div>
    </Panel>
    <Kpis loading={result.loading} error={result.error} items={[
      {label:"Item revenue", value:currency(revenue), icon:"revenue", note:"Selected range"},
      {label:"Orders with items", value:number(orders), icon:"orders", note:"Selected range"},
      {label:"Average monthly revenue", value:currency(rows.length ? revenue / rows.length : 0), icon:"average", note:"Months with sales"},
      {label:"Months with sales", value:number(rows.length), icon:"sales", note:"Selected range"},
    ]}/>
    <Panel title="Monthly revenue" subtitle="Revenue from item prices, excluding freight." action={<span className="chart-tag">Monthly</span>}>
      <State loading={result.loading} error={result.error} empty={!rows.length}><TrendChart data={rows}/></State>
    </Panel>
    {best && <Panel title="Period insight"><Insight icon="sales" label="Best-performing month" title={month(best.month)} value={currency(best.monthly_sales)}>Highest revenue in the selected range.</Insight></Panel>}
  </>;
}
