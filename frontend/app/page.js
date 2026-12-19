"use client";
import Link from "next/link";
import { useApi, PageHeader, Panel, Kpis, State, Insight, currency, number, name, month } from "../components/analytics";
import { TrendChart } from "../components/Charts";
import Analyst from "../components/Analyst";
import GeographicOverview from "../components/GeographicOverview";
import Icon from "../components/Icon";

export default function Dashboard() {
  const overview = useApi("/analytics/overview");
  const trend = useApi("/analytics/sales-trend");
  const products = useApi("/analytics/product-performance");
  const cities = useApi("/analytics/customer-insights");
  const o = overview.data;
  const best = trend.data?.reduce((a, b) => !a || b.monthly_sales > a.monthly_sales ? b : a, null);
  const product = products.data?.[0], city = cities.data?.[0];
  return <>
    <PageHeader eyebrow="Workspace overview" title="Retail overview" description="A clear view of your retail performance across sales, products and customers."
      action={<Link href="/sales" className="secondary-button">Explore sales <Icon name="arrow" size={16}/></Link>}/>
    <Kpis loading={overview.loading} error={overview.error} items={[
      {label:"Item revenue", value:currency(o?.total_revenue), icon:"revenue", note:"Excludes freight"},
      {label:"Total orders", value:number(o?.total_orders), icon:"orders", note:o ? `${number(o.delivered_orders)} delivered` : "All order statuses"},
      {label:"Total customers", value:number(o?.total_customers), icon:"customers", note:"Unique customers"},
      {label:"Average order value", value:currency(o?.average_order_value), icon:"average", note:"Item revenue per order"},
    ]}/>
    {overview.error && <State error/>}
    <GeographicOverview/>
    <div className="dashboard-grid">
      <Panel title="Revenue trend" subtitle="Monthly item revenue over the full dataset." action={<span className="chart-tag">Monthly</span>}>
        <State loading={trend.loading} error={trend.error} empty={!trend.data?.length}><TrendChart data={trend.data || []}/></State>
      </Panel>
      <Panel title="Business insights" subtitle="Highlights from the current dataset." className="insights-panel">
        <Insight icon="sales" label="Best sales month" title={best ? month(best.month) : "—"} value={best && currency(best.monthly_sales)}/>
        <Insight icon="products" label="Leading category" title={product ? name(product.category) : "—"} value={product && currency(product.total_sales)}/>
        <Insight icon="pin" label="Leading city" title={city ? name(city.city) + ", " + city.state : "—"} value={city && currency(city.total_sales)}/>
      </Panel>
    </div>
    <Analyst/>
  </>;
}
