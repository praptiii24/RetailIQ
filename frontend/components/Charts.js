"use client";

import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { currency, compactMoney, month, name } from "./analytics";

const tooltipStyle = {border: "1px solid #36506c", background: "#14263d", borderRadius: 10, boxShadow: "0 8px 24px #152b4814", fontSize: 12, color: "#e5efff"};
export function TrendChart({ data }) {
  return <div className="chart trend-chart"><ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{top: 12, right: 12, left: 0, bottom: 4}}>
      <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#32c6ee" stopOpacity={0.34}/><stop offset="100%" stopColor="#32c6ee" stopOpacity={0.015}/></linearGradient></defs>
      <CartesianGrid vertical={false} stroke="#263c54" strokeDasharray="3 4"/>
      <XAxis dataKey="month" tickFormatter={v => month(v, true)} tick={{fontSize: 11, fill: "#94a8c4"}} axisLine={false} tickLine={false} minTickGap={35}/>
      <YAxis tickFormatter={compactMoney} tick={{fontSize: 11, fill: "#94a8c4"}} axisLine={false} tickLine={false} width={69}/>
      <Tooltip contentStyle={tooltipStyle} itemStyle={{color:"#81e5f6"}} labelStyle={{color:"#d6e8ff"}} labelFormatter={v => month(v)} formatter={v => [currency(v), "Revenue"]}/>
      <Area type="monotone" dataKey="monthly_sales" stroke="#56d8f1" strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{r: 5}} isAnimationActive={false}/>
    </AreaChart>
  </ResponsiveContainer></div>;
}
export function RankingChart({ data, labelKey }) {
  const chartData = data.map(row => ({...row, label: name(row[labelKey])}));
  return <div className="chart ranking-chart"><ResponsiveContainer width="100%" height="100%">
    <BarChart data={chartData} layout="vertical" margin={{top: 4, right: 16, left: 0, bottom: 0}}>
      <CartesianGrid horizontal={false} stroke="#263c54" strokeDasharray="3 4"/>
      <XAxis type="number" tickFormatter={compactMoney} tick={{fontSize: 10, fill: "#94a8c4"}} axisLine={false} tickLine={false}/>
      <YAxis type="category" dataKey="label" width={110} tick={{fontSize: 11, fill: "#a8bad1"}} axisLine={false} tickLine={false} interval={0}/>
      <Tooltip contentStyle={tooltipStyle} itemStyle={{color:"#81e5f6"}} labelStyle={{color:"#d6e8ff"}} formatter={v => [currency(v), "Revenue"]} cursor={{fill: "#203c55"}}/>
      <defs><linearGradient id="categoryFill" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stopColor="#2357b9"/><stop offset="100%" stopColor="#54d6ee"/></linearGradient></defs>
      <Bar dataKey="total_sales" fill="url(#categoryFill)" radius={[0, 5, 5, 0]} maxBarSize={22} isAnimationActive={false}/>
    </BarChart>
  </ResponsiveContainer></div>;
}
export function DataTable({ columns, rows, rowKey }) {
  return <div className="table-scroll"><table><thead><tr>{columns.map(c => <th key={c.label} scope="col">{c.label}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={rowKey(row)}>{columns.map(c => <td key={c.label} className={c.emphasis ? "table-emphasis" : ""}>{c.render(row)}</td>)}</tr>)}</tbody>
  </table></div>;
}
