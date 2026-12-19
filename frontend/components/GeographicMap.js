"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { useApi, Panel, State, currency, number, name } from "./analytics";
import { locationKey, searchLocations, stateNames } from "./geographic-utils.mjs";
import GlobeViewport from "./GlobeViewport";
import FlatScene from "./FlatScene";
import Icon from "./Icon";

const EMPTY = [];
export function CityMetrics({city, label = "Selected location"}) {
  return <div className="selected-city" aria-live="polite">
    <div className="insight-label">{label}</div>
    <h3>{name(city.city)}, {city.state}</h3>
    <dl><div><dt>Customers</dt><dd>{number(city.total_customers)}</dd></div>
      <div><dt>Orders</dt><dd>{number(city.total_orders)}</dd></div>
      <div><dt>Item revenue</dt><dd>{currency(city.total_sales)}</dd></div></dl>
  </div>;
}
export default function GeographicMap() {
  const result = useApi("/analytics/geographic");
  const locations = result.data?.locations || EMPTY;
  const scene = useRef(null), details = useRef(null);
  const [view, setView] = useState("globe");
  const [selected, setSelected] = useState(null);
  const [aggregation, setAggregation] = useState("city");
  const [selectedState, setSelectedState] = useState(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(20);
  const [members, setMembers] = useState(null);
  const matches = useMemo(() => searchLocations(locations, search), [locations, search]);
  const select = useCallback(city => {
    setAggregation("city"); setSelected(city); setSelectedState(null); setMembers(null); setSearch("");
    if (window.matchMedia("(max-width: 760px)").matches) {
      requestAnimationFrame(() => details.current?.scrollIntoView({block:"nearest", behavior:"smooth"}));
    }
  }, []);
  const cluster = useCallback(cities => { setMembers(cities); setSelected(null); setSelectedState(null); setSearch(""); }, []);
  const selectState = useCallback(state => { setSelectedState(state); setSelected(null); setMembers(null); setSearch(""); }, []);
  function focus(city) {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setAggregation("city"); setSelected(city); setSelectedState(null); setMembers(null); setSearch("");
    scene.current?.focus(city);
  }
  function changeView(next) {
    if (next !== view) {
      setMembers(null); setView(next); setAggregation("city"); setSelectedState(null);
    }
  }
  function changeAggregation(next) {
    setAggregation(next); setSelected(null); setSelectedState(null); setMembers(null);
    scene.current?.brazil();
  }
  const sceneProps = {locations, selected, aggregation, selectedState:selectedState?.state,
    onSelect:select, onCluster:cluster, onState:selectState};
  return <Panel title="Geographic intelligence" subtitle="Explore Brazilian city activity in 3D or on the street map."
    className="geo-panel" action={<div className="segmented" aria-label="Geographic view">
      <button aria-pressed={view === "globe"} onClick={() => changeView("globe")}><Icon name="globe" size={16}/> Globe</button>
      <button aria-pressed={view === "flat"} onClick={() => changeView("flat")}><Icon name="map" size={16}/> Flat map</button>
    </div>}>
    <div className="map-layout">
      <div className="map-wrap">
        {view === "globe" ? <GlobeViewport ref={scene} {...sceneProps}/> : <FlatScene ref={scene} {...sceneProps}/>}
        <div className="map-actions"><button onClick={() => scene.current?.brazil()}><Icon name="target" size={15}/> Brazil</button>
          {view === "flat" && <button onClick={() => scene.current?.reset()}>World</button>}</div>
      </div>
      <div className="map-details" ref={details}>
        {view === "globe" && <div className="geo-layer-control">
          <span className="insight-label">Visualization layer</span>
          <div className="segmented" aria-label="Visualization layer">
            <button aria-pressed={aggregation === "city"} onClick={() => changeAggregation("city")}>Cities</button>
            <button aria-pressed={aggregation === "state"} onClick={() => changeAggregation("state")}>States</button>
            <button aria-pressed={aggregation === "density"} onClick={() => changeAggregation("density")}>Heatmap</button>
          </div>
        </div>}
        <label className="search-label">Find a city or state
          <input type="search" value={search} onChange={e => {setSearch(e.target.value); setLimit(20); setMembers(null);}}
            placeholder="e.g. São Paulo or SP"/>
        </label>
        {search.trim() && <div className="search-results" aria-live="polite">
          <p>{number(matches.length)} matching locations</p>
          {matches.slice(0, limit).map(city => <button key={locationKey(city)} onClick={() => focus(city)}>{name(city.city)}, {city.state}</button>)}
          {matches.length > limit && <button onClick={() => setLimit(n => n + 20)}>Show more results</button>}
        </div>}
        {members && <div className="search-results"><p>Locations in this cluster</p>
          {members.map(city => <button key={locationKey(city)} onClick={() => focus(city)}>{name(city.city)}, {city.state}</button>)}
          <button onClick={() => setMembers(null)}>Close list</button></div>}
        {selectedState ? <><div className="selected-city" aria-live="polite">
          <div className="insight-label">Mapped state totals</div><h3>{stateNames[selectedState.state] || selectedState.state} · {selectedState.state}</h3>
          <dl><div><dt>City records</dt><dd>{number(selectedState.members.length)}</dd></div>
            <div><dt>City customer counts</dt><dd>{number(selectedState.customers)}</dd></div>
            <div><dt>Orders</dt><dd>{number(selectedState.orders)}</dd></div>
            <div><dt>Item revenue</dt><dd>{currency(selectedState.revenue)}</dd></div></dl>
          <p className="footnote">Anchored at the highest-revenue mapped city. Customer counts sum city totals.</p>
        </div><button className="text-button" onClick={() => setSelectedState(null)}>Clear selection</button></>
          : selected ? <><CityMetrics city={selected}/><button className="text-button" onClick={() => setSelected(null)}>Clear selection</button></>
          : <div className="map-hint"><Icon name="pin" size={22}/><p>Select a city or search to view its metrics. Select a cluster to zoom in.</p></div>}
        {aggregation === "density" && view === "globe" && <div className="heat-legend"><span>Lower</span><i/><span>Higher</span></div>}
        <div className="map-legend"><span className="legend-dot"/> {view === "globe" ? aggregation === "state" ? "State revenue columns at leading mapped cities" : aggregation === "density" ? "Heatmap intensity shows nearby item revenue on a logarithmic scale" : "Column height scales with grouped item revenue" : "Points represent cities"} </div>
        <p className="footnote">Drag to orbit, scroll or pinch to zoom, and right-drag or use two fingers to pan. Column heights use the square root of summed item revenue, relative to the largest group at this zoom. The heatmap smooths revenue around each mapped city and uses a logarithmic intensity scale.</p>
      </div>
    </div>
    <State loading={result.loading} error={result.error}/>
    {result.data && <p className="footnote">{number(locations.length)} mapped city/state records. Coordinates are approximate city representatives from matching Olist ZIP records. {number(result.data.unlocated.cities)} city/state records lack a match. <span>Globe boundaries · Natural Earth</span>{view === "flat" && <> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Report a map issue</a></>}</p>}
  </Panel>;
}
