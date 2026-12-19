"use client";
import { useApi, PageHeader, Panel, Kpis, State, Insight, currency, number, name } from "../../components/analytics";
import { RankingChart, DataTable } from "../../components/Charts";

export default function Products() {
  const result = useApi("/analytics/product-performance");
  const rows = result.data || [], top = rows[0];
  const sum = key => rows.reduce((s, r) => s + r[key], 0);
  return <>
    <PageHeader eyebrow="Category analysis" title="Product analytics" description="Compare product category performance by item revenue and sales volume."/>
    <Kpis loading={result.loading} error={result.error} items={[
      {label:"Categories shown", value:number(rows.length), icon:"products", note:"Top 10 by revenue"},
      {label:"Items sold", value:number(sum("items_sold")), icon:"orders", note:"Top 10 categories"},
      {label:"Category orders", value:number(sum("total_orders")), icon:"sales", note:"Orders may span categories"},
      {label:"Item revenue", value:currency(sum("total_sales")), icon:"revenue", note:"Top 10 categories"},
    ]}/>
    <Panel title="Revenue by category" subtitle="Top 10 categories ranked by item revenue.">
      <State loading={result.loading} error={result.error} empty={!rows.length}><RankingChart data={rows} labelKey="category"/></State>
    </Panel>
    <Panel title="Category performance" subtitle="Revenue excludes freight charges.">
      <State loading={result.loading} error={result.error} empty={!rows.length}><DataTable rows={rows} rowKey={r => r.category} columns={[
        {label:"Category", render:r => name(r.category)}, {label:"Items sold", render:r => number(r.items_sold)},
        {label:"Orders", render:r => number(r.total_orders)}, {label:"Revenue", emphasis:true, render:r => currency(r.total_sales)},
      ]}/></State>
    </Panel>
    {top && <Panel title="Category insight"><Insight icon="products" label="Highest revenue category" title={name(top.category)} value={currency(top.total_sales)}/></Panel>}
  </>;
}
