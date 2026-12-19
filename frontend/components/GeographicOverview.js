"use client";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { useApi, Panel, State, currency, number } from "./analytics";
import { CityMetrics } from "./GeographicMap";
import GlobeViewport from "./GlobeViewport";
import Icon from "./Icon";

const EMPTY = [];
export default function GeographicOverview() {
  const result = useApi("/analytics/geographic");
  const locations = result.data?.locations || EMPTY;
  const [selected, setSelected] = useState(null);
  const [members, setMembers] = useState(null);
  const globe = useRef(null);
  const select = useCallback(city => { setSelected(city); setMembers(null); }, []);
  const cluster = useCallback(cities => setMembers(cities), []);
  const total = locations.reduce((sum, city) => sum + city.total_sales, 0);
  return <Panel title="Geographic overview" subtitle="A spatial view of Olist retail activity across Brazil." className="overview-geo"
    action={<Link href="/customers" className="secondary-button">Open explorer <Icon name="arrow" size={16}/></Link>}>
    <div className="overview-geo-grid">
      <GlobeViewport ref={globe} locations={locations} selected={selected} onSelect={select} onCluster={cluster} compact/>
      <div className="overview-geo-details">
        <div className="eyebrow">Brazil coverage</div>
        <div className="geo-stat"><span>Mapped city records</span><strong>{result.data ? number(locations.length) : "—"}</strong></div>
        <div className="geo-stat"><span>Mapped item revenue</span><strong>{result.data ? currency(total) : "—"}</strong></div>
        {members ? <div className="search-results"><p>Cluster locations</p>{members.map(city =>
          <button key={city.city + city.state} onClick={() => {select(city); globe.current?.focus(city);}}>{city.city}, {city.state}</button>)}</div>
          : (selected || locations[0]) && <CityMetrics city={selected || locations[0]} label={selected ? "Selected location" : "Leading mapped city"}/>}
        <State loading={result.loading} error={result.error}/>
      </div>
    </div>
    <p className="footnote">City representatives use matched Olist ZIP coordinates. Column height scales with the square root of grouped item revenue relative to the largest visible group. Globe boundaries · Natural Earth.</p>
  </Panel>;
}
