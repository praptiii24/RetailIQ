"use client";
import dynamic from "next/dynamic";
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import Icon from "./Icon";

const GlobeScene = dynamic(() => import("./GlobeScene"), {
  ssr: false, loading: () => <div className="globe-status" role="status"><span className="spinner"/> Loading Earth…</div>,
});

const GlobeViewport = forwardRef(function GlobeViewport({locations, selected, aggregation = "city", selectedState, onSelect, onCluster, onState, compact = false}, ref) {
  const scene = useRef(null);
  const [rotate, setRotate] = useState(false);
  const stop = useCallback(() => setRotate(false), []);
  useImperativeHandle(ref, () => ({
    focus(city) { stop(); scene.current?.focus(city); },
    brazil() { stop(); scene.current?.brazil(); },
    reset() { stop(); scene.current?.reset(); },
    zoom(amount) { stop(); scene.current?.zoom(amount); },
  }), [stop]);
  return <div className={`globe-viewport ${compact ? "compact-globe" : ""}`}>
    <div className="globe-orbit orbit-one"/><div className="globe-orbit orbit-two"/>
    <GlobeScene ref={scene} locations={locations} selected={selected} autoRotate={rotate}
      aggregation={aggregation} selectedState={selectedState}
      onSelect={onSelect} onCluster={onCluster} onState={onState} onInteract={stop}/>
    <div className="globe-label"><span className="signal-dot"/> 3D EARTH</div>
    <div className="globe-zoom">
      <button aria-label="Zoom in" onClick={() => scene.current?.zoom(0.72)}><Icon name="plus" size={17}/></button>
      <button aria-label="Zoom out" onClick={() => scene.current?.zoom(1.38)}><Icon name="minus" size={17}/></button>
    </div>
    <div className="globe-tools">
      <button onClick={() => setRotate(v => !v)} aria-pressed={rotate}><Icon name={rotate ? "pause" : "rotate"} size={15}/>{rotate ? "Pause" : "Rotate"}</button>
      <button onClick={() => {stop(); scene.current?.reset();}}><Icon name="reset" size={15}/> Reset</button>
    </div>
  </div>;
});
export default GlobeViewport;
