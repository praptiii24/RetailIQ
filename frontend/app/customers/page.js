"use client";
import { useApi, PageHeader, Panel, Kpis, State, Insight, currency, number, name } from "../../components/analytics";
import { RankingChart, DataTable } from "../../components/Charts";
import GeographicMap from "../../components/GeographicMap";

export default function Customers() {
  const result = useApi("/analytics/customer-insights");
  const overview = useApi("/analytics/overview");
  const rows = result.data || [], top = rows[0];
  const sum = key => rows.reduce((s, r) => s + r[key], 0);
  return <>
    <PageHeader eyebrow="Customer analysis" title="Customer analytics" description="Explore where customers shop and how revenue varies across cities."/>
    <Kpis loading={result.loading || overview.loading} error={result.error || overview.error} items={[
      {label:"Total customers", value:number(overview.data?.total_customers), icon:"customers", note:"All unique customers"},
      {label:"Cities shown", value:number(rows.length), icon:"pin", note:"Top 10 by revenue"},
      {label:"Customers in top cities", value:number(sum("total_customers")), icon:"customers", note:"Sum of city counts"},
      {label:"Top-city revenue", value:currency(sum("total_sales")), icon:"revenue", note:"Top 10 cities only"},
    ]}/>
    <GeographicMap/>
    <Panel title="Revenue by city" subtitle="Top 10 customer cities by item revenue.">
      <State loading={result.loading} error={result.error} empty={!rows.length}><RankingChart data={rows} labelKey="city"/></State>
    </Panel>
    <Panel title="City performance" subtitle="Customer and order counts are distinct within each city.">
      <State loading={result.loading} error={result.error} empty={!rows.length}><DataTable rows={rows} rowKey={r => r.city + r.state} columns={[
        {label:"City", render:r => name(r.city) + ", " + r.state}, {label:"Customers", render:r => number(r.total_customers)},
        {label:"Orders", render:r => number(r.total_orders)}, {label:"Revenue", emphasis:true, render:r => currency(r.total_sales)},
      ]}/></State>
    </Panel>
    {top && <Panel title="City insight"><Insight icon="pin" label="Highest revenue city" title={name(top.city) + ", " + top.state} value={currency(top.total_sales)}/></Panel>}
  </>;
}
