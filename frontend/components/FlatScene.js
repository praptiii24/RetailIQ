"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { locationKey } from "./geographic-utils.mjs";

const BRAZIL = [[-33.8, -73.9], [5.3, -34.7]];
const EMPTY = [];
const FlatScene = forwardRef(function FlatScene({locations = EMPTY, selected, onSelect, onCluster}, ref) {
  const host = useRef(null), map = useRef(null), latest = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => { latest.current = {locations, selected, onSelect, onCluster}; }, [locations, selected, onSelect, onCluster]);
  useImperativeHandle(ref, () => ({
    focus(city) { map.current?.instance.setView([city.latitude, city.longitude], 10); },
    brazil() { map.current?.instance.fitBounds(BRAZIL, {padding: [18, 18], maxZoom: 5}); },
    reset() { map.current?.instance.fitWorld({padding: [8, 8], maxZoom: 2}); },
    zoom(amount) { if (amount < 1) map.current?.instance.zoomIn(); else map.current?.instance.zoomOut(); },
  }), []);
  useEffect(() => {
    let disposed = false, observer;
    import("leaflet").then(module => {
      if (disposed || !host.current) return;
      const L = module.default || module;
      const instance = L.map(host.current, {preferCanvas:true, scrollWheelZoom:false, minZoom:0, maxZoom:19,
        maxBounds:[[-85,-180],[85,180]], maxBoundsViscosity:1}).fitBounds(BRAZIL, {padding:[18,18], maxZoom:5});
      const city = latest.current?.selected;
      if (city) instance.setView([city.latitude, city.longitude], 10);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom:19, noWrap:true, updateWhenIdle:true, updateWhenZooming:false, detectRetina:false,
        referrerPolicy:"strict-origin-when-cross-origin",
      }).addTo(instance);
      map.current = {instance, L, layer:L.layerGroup().addTo(instance)};
      observer = new ResizeObserver(() => instance.invalidateSize({pan:false}));
      observer.observe(host.current); setReady(true);
    }).catch(() => { if (!disposed) setError(true); });
    return () => { disposed = true; observer?.disconnect(); map.current?.instance.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!ready || !map.current) return;
    const {instance, L, layer} = map.current;
    function draw() {
      layer.clearLayers();
      const viewport = instance.getPixelBounds(), padding = viewport.getSize().multiplyBy(0.12);
      const bounds = L.bounds(viewport.min.subtract(padding), viewport.max.add(padding));
      const selectedKey = selected && locationKey(selected);
      const cells = new Map();
      for (const city of locations) {
        if (locationKey(city) === selectedKey) continue;
        const point = instance.project([city.latitude, city.longitude]);
        if (!bounds.contains(point)) continue;
        const key = Math.floor(point.x/48) + ":" + Math.floor(point.y/48);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(city);
      }
      for (const members of cells.values()) {
        if (members.length === 1) {
          const city = members[0];
          L.circleMarker([city.latitude, city.longitude], {radius:5,color:"#58d8ff",weight:1.5,
            fillColor:"#147ce9",fillOpacity:0.85}).on("click", () => latest.current?.onSelect?.(city)).addTo(layer);
        } else {
          const box = L.latLngBounds(members.map(c => [c.latitude,c.longitude]));
          const icon = L.divIcon({className:"geo-cluster", html:`<span>${members.length}</span>`,iconSize:[36,36],iconAnchor:[18,18]});
          L.marker(box.getCenter(), {icon, title:`${members.length} city representatives`}).on("click", () => {
            if (instance.getZoom() >= 18) latest.current?.onCluster?.(members);
            else instance.setView(box.getCenter(), Math.min(18, Math.max(instance.getZoom()+1,instance.getBoundsZoom(box)-1)));
          }).addTo(layer);
        }
      }
      if (selected) L.marker([selected.latitude,selected.longitude], {icon:L.divIcon({
        className:"geo-selected-marker",html:"<span></span>",iconSize:[26,26],iconAnchor:[13,13],
      })}).addTo(layer);
    }
    draw(); instance.on("moveend zoomend resize", draw);
    return () => { instance.off("moveend zoomend resize", draw); layer.clearLayers(); };
  }, [ready, locations, selected]);
  return <div className="flat-scene" ref={host} aria-label="Interactive flat map of Brazilian cities">
    {!ready && <div className="globe-status" role="status">{error ? "Flat map unavailable." : "Loading map…"}</div>}
  </div>;
});
export default FlatScene;
