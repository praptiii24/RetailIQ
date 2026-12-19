"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { groupCities, groupStates } from "./globe-math.mjs";
import { locationKey } from "./geographic-utils.mjs";

const EMPTY = [];
const BRAZIL = {latitude: -14, longitude: -52};

function direction(latitude, longitude) {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude);
  return new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
}

async function earthTexture(signal) {
  const image = new Image();
  image.src = "/geography/earth-atmosphere.jpg";
  const [countries] = await Promise.all([
    fetch("/geography/countries.json", {signal}).then(r => {
      if (!r.ok) throw new Error("Boundary data unavailable");
      return r.json();
    }),
    new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; if (image.complete && image.naturalWidth) resolve(); }),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 2048; canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(3, 15, 35, 0.53)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const country of countries) {
    const polygons = country.type === "Polygon" ? [country.coordinates] : country.coordinates;
    const brazil = country.name === "Brazil";
    for (const polygon of polygons) {
      ctx.beginPath();
      for (const ring of polygon) {
        let previous = null;
        for (const [lon, lat] of ring) {
          const x = (lon + 180) / 360 * canvas.width;
          const y = (90 - lat) / 180 * canvas.height;
          if (!previous || Math.abs(lon - previous) > 180) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          previous = lon;
        }
        if (brazil) ctx.closePath();
      }
      if (brazil) { ctx.fillStyle = "rgba(18, 185, 217, 0.48)"; ctx.fill("evenodd"); }
      ctx.strokeStyle = brazil ? "rgba(91, 238, 255, 0.95)" : "rgba(106, 171, 194, 0.45)";
      ctx.lineWidth = 0.75;
      if (!brazil) ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return {texture, brazil: countries.find(country => country.name === "Brazil")};
}

function createDensityTexture(locations) {
  const width = 1024, height = 512, radius = 6;
  const values = new Float32Array(width * height);
  for (const city of locations) {
    const x = (city.longitude + 180) / 360 * width;
    const y = (90 - city.latitude) / 180 * height;
    for (let py = Math.max(0, Math.floor(y - radius)); py <= Math.min(height - 1, Math.ceil(y + radius)); py++) {
      for (let px = Math.floor(x - radius); px <= Math.ceil(x + radius); px++) {
        const d2 = ((px - x) ** 2 + (py - y) ** 2) / (radius * radius);
        if (d2 > 1) continue;
        const wrappedX = (px + width) % width;
        values[py * width + wrappedX] += Math.max(0, city.total_sales) * Math.exp(-3 * d2);
      }
    }
  }
  let max = 0;
  for (const value of values) max = Math.max(max, value);
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(width, height);
  const logMax = Math.log1p(max);
  if (max) for (let i = 0; i < values.length; i++) {
    const intensity = Math.log1p(values[i]) / logMax;
    const offset = i * 4;
    image.data[offset] = Math.round(20 + 235 * intensity ** 2);
    image.data[offset + 1] = Math.round(115 + 125 * intensity);
    image.data[offset + 2] = Math.round(245 - 130 * intensity);
    image.data[offset + 3] = Math.round(215 * intensity);
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function brazilOutline(country) {
  const vertices = [];
  const polygons = country.type === "Polygon" ? [country.coordinates] : country.coordinates;
  for (const polygon of polygons) for (const ring of polygon) {
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = [ring[i - 1], ring[i]];
      if (Math.abs(b[0] - a[0]) > 180) continue;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 0.3));
      for (let j = 0; j < steps; j++) for (const t of [j / steps, (j + 1) / steps]) {
        const point = direction(a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t).multiplyScalar(1.0018);
        vertices.push(point.x, point.y, point.z);
      }
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
}

const GlobeScene = forwardRef(function GlobeScene({
  locations = EMPTY, selected, aggregation = "city", selectedState, autoRotate = false,
  onSelect, onCluster, onState, onInteract,
}, ref) {
  const host = useRef(null);
  const sceneRef = useRef(null);
  const latest = useRef(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    latest.current = {locations, selected, aggregation, selectedState, autoRotate, onSelect, onCluster, onState, onInteract};
    sceneRef.current?.rebuild();
    if (sceneRef.current) sceneRef.current.controls.autoRotate = autoRotate;
  }, [locations, selected, aggregation, selectedState, autoRotate, onSelect, onCluster, onState, onInteract]);

  useImperativeHandle(ref, () => ({
    focus(city) { sceneRef.current?.fly(city, 1.5); },
    brazil() { sceneRef.current?.fly(BRAZIL, 3.15); },
    reset() { sceneRef.current?.fly(BRAZIL, 3.8); },
    zoom(amount) { sceneRef.current?.zoom(amount); },
  }), []);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer, controls, observer, frame = 0, disposed = false, texture;
    const abort = new AbortController();
    const resources = [];
    const own = resource => { resources.push(resource); return resource; };
    try {
      renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: "high-performance"});
    } catch {
      setStatus("error");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(39, 1, 0.05, 30);
    const initial = latest.current?.selected;
    camera.position.copy(direction(initial?.latitude ?? BRAZIL.latitude, initial?.longitude ?? BRAZIL.longitude))
      .multiplyScalar(initial ? 1.5 : 3.8);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 1.28;
    controls.maxDistance = 6;
    controls.autoRotateSpeed = 0.45;
    controls.autoRotate = latest.current?.autoRotate || false;
    const earthMaterial = own(new THREE.MeshPhongMaterial({color: 0xffffff, shininess: 8, specular: 0x183958}));
    const earth = new THREE.Mesh(own(new THREE.SphereGeometry(1, 96, 64)), earthMaterial);
    scene.add(earth);
    const heatMaterial = own(new THREE.MeshBasicMaterial({transparent:true, depthWrite:false}));
    const heat = new THREE.Mesh(earth.geometry, heatMaterial);
    heat.scale.setScalar(1.001);
    heat.visible = false;
    scene.add(heat);
    let heatTexture, heatLocations;
    scene.add(new THREE.AmbientLight(0xd8edff, 1.65));
    const light = new THREE.DirectionalLight(0xa9deff, 1.7);
    light.position.set(3, 2, 4);
    scene.add(light);
    const atmosphereMaterial = own(new THREE.ShaderMaterial({
      uniforms: {}, transparent: true, depthWrite: false, side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 n; varying vec3 v;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.0);
          n = normalize(normalMatrix * normal); v = normalize(-p.xyz);
          gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 n; varying vec3 v;
        void main() { float a = pow(1.0 - abs(dot(normalize(n), normalize(v))), 3.0);
          gl_FragColor = vec4(0.06, 0.46, 1.0, a * 0.55); }`,
    }));
    scene.add(new THREE.Mesh(own(new THREE.SphereGeometry(1.035, 64, 48)), atmosphereMaterial));

    const columnGeometry = own(new THREE.CylinderGeometry(0.65, 1, 1, 6));
    const columnMaterial = own(new THREE.MeshBasicMaterial({color: 0xffffff}));
    const capGeometry = own(new THREE.SphereGeometry(1, 8, 6));
    const capMaterial = own(new THREE.MeshBasicMaterial({color: 0xa5f5ff}));
    const ringGeometry = own(new THREE.RingGeometry(0.72, 1, 20));
    const ringMaterial = own(new THREE.MeshBasicMaterial({
      color: 0x3bdfff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    const selectedMaterial = own(new THREE.MeshBasicMaterial({
      color: 0xffe49b, side: THREE.DoubleSide, transparent: true, opacity: 0.95,
    }));
    const group = new THREE.Group();
    scene.add(group);
    const yAxis = new THREE.Vector3(0, 1, 0), zAxis = new THREE.Vector3(0, 0, 1);
    const dummy = new THREE.Object3D();
    let columns, groups = [], pickPoints = [], flight = null, lastBand = -1, lastTime = 0;
    let needsRender = true, visible = true;
    const clearInstances = () => {
      for (const child of [...group.children]) {
        group.remove(child);
        if (child.isInstancedMesh) child.dispose();
      }
    };
    function rebuild() {
      if (disposed) return;
      needsRender = true;
      clearInstances();
      const data = latest.current;
      if (!data) return;
      const distance = camera.position.distanceTo(controls.target);
      lastBand = Math.round(distance * 12);
      const selectedKey = data.selected ? locationKey(data.selected) : null;
      const density = data.aggregation === "density";
      heat.visible = density;
      if (density && heatLocations !== data.locations) {
        heatTexture?.dispose();
        heatTexture = createDensityTexture(data.locations);
        heatLocations = data.locations;
        heatMaterial.map = heatTexture;
        heatMaterial.needsUpdate = true;
      }
      groups = data.aggregation === "state"
        ? groupStates(data.locations).map(state => ({...state, selected: state.state === data.selectedState}))
        : groupCities(data.locations, distance, selectedKey, locationKey);
      if (data.selected && data.aggregation !== "state") groups.push({members: [data.selected], latitude: data.selected.latitude,
        longitude: data.selected.longitude, revenue: data.selected.total_sales, selected: true});
      if (!groups.length) { columns = null; pickPoints = []; return; }
      if (density) {
        columns = null;
        pickPoints = groups.map(g => {
          const normal = direction(g.latitude, g.longitude);
          return {normal, tip:normal.clone().multiplyScalar(1.003)};
        });
        return;
      }
      const max = Math.max(1, ...groups.map(g => g.revenue));
      columns = new THREE.InstancedMesh(columnGeometry, columnMaterial, groups.length);
      const caps = new THREE.InstancedMesh(capGeometry, capMaterial, groups.length);
      const rings = new THREE.InstancedMesh(ringGeometry, ringMaterial, groups.length);
      const color = new THREE.Color();
      const visualScale = THREE.MathUtils.clamp((distance - 1) / 2.8, 0.055, 1.15);
      pickPoints = [];
      groups.forEach((g, index) => {
        const normal = direction(g.latitude, g.longitude);
        const ratio = Math.sqrt(Math.max(0, g.revenue) / max);
        const height = (0.009 + 0.19 * ratio) * visualScale;
        const radius = (g.selected ? 0.009 : 0.0035 + 0.003 * ratio) * visualScale;
        pickPoints.push({normal, tip: normal.clone().multiplyScalar(1.003 + height)});
        dummy.position.copy(normal).multiplyScalar(1.002 + height / 2);
        dummy.quaternion.setFromUnitVectors(yAxis, normal);
        dummy.scale.set(radius, height, radius);
        dummy.updateMatrix();
        columns.setMatrixAt(index, dummy.matrix);
        color.set(g.selected ? 0xffdc80 : 0x18b9ff).lerp(new THREE.Color(0x79f4ff), ratio * 0.65);
        columns.setColorAt(index, color);
        dummy.position.copy(normal).multiplyScalar(1.003 + height);
        dummy.quaternion.identity();
        dummy.scale.setScalar(radius * 1.15);
        dummy.updateMatrix(); caps.setMatrixAt(index, dummy.matrix);
        dummy.position.copy(normal).multiplyScalar(1.004);
        dummy.quaternion.setFromUnitVectors(zAxis, normal);
        dummy.scale.setScalar(g.selected ? 0.034 * visualScale : radius * 2.7);
        dummy.updateMatrix(); rings.setMatrixAt(index, dummy.matrix);
        if (g.selected) {
          const ring = new THREE.Mesh(ringGeometry, selectedMaterial);
          ring.position.copy(normal).multiplyScalar(1.006);
          ring.quaternion.setFromUnitVectors(zAxis, normal);
          ring.scale.setScalar(0.04 * visualScale);
          group.add(ring);
        }
      });
      group.add(columns, caps, rings);
    }
    function fly(location, distance) {
      const from = camera.position.clone().sub(controls.target).normalize();
      const to = direction(location.latitude, location.longitude);
      flight = {
        start: performance.now(), from, rotation: new THREE.Quaternion().setFromUnitVectors(from, to),
        distance: camera.position.distanceTo(controls.target), toDistance: distance,
        target: controls.target.clone(), toTarget: new THREE.Vector3(),
      };
    }
    function zoom(amount) {
      const normal = camera.position.clone().sub(controls.target);
      const distance = normal.length();
      flight = {
        start: performance.now(), from: normal.normalize(), rotation: new THREE.Quaternion(),
        distance, toDistance: THREE.MathUtils.clamp(distance * amount, controls.minDistance, controls.maxDistance),
        target: controls.target.clone(), toTarget: controls.target.clone(),
      };
    }
    sceneRef.current = {controls, rebuild, fly, zoom};
    rebuild();
    const resize = () => {
      const width = Math.max(1, element.clientWidth), height = Math.max(1, element.clientHeight);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      needsRender = true;
    };
    observer = new ResizeObserver(resize);
    observer.observe(element); resize();
    const visibility = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) needsRender = true;
    });
    visibility.observe(element);
    const start = () => { flight = null; latest.current?.onInteract?.(); };
    controls.addEventListener("start", start);
    controls.addEventListener("end", rebuild);
    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
    let down = null;
    const pointerDown = event => { down = {x: event.clientX, y: event.clientY, id: event.pointerId}; };
    const pointerUp = event => {
      if (!down || down.id !== event.pointerId || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 6 ||
          (!columns && latest.current?.aggregation !== "density")) return;
      down = null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hits = latest.current?.aggregation === "density" ? [] : raycaster.intersectObjects([earth, columns], false);
      let index = hits.length && hits[0].object === columns ? hits[0].instanceId : -1;
      if (index < 0) {
        // A small screen-space hit target keeps thin columns usable on touch.
        let closest = event.pointerType === "touch" ? 18 : 10;
        const projected = new THREE.Vector3();
        pickPoints.forEach((point, i) => {
          if (point.normal.dot(camera.position) < 1) return;
          projected.copy(point.tip).project(camera);
          if (projected.z < -1 || projected.z > 1) return;
          const x = rect.left + (projected.x + 1) * rect.width / 2;
          const y = rect.top + (1 - projected.y) * rect.height / 2;
          const distance = Math.hypot(event.clientX - x, event.clientY - y);
          if (distance < closest) { closest = distance; index = i; }
        });
      }
      const cell = groups[index];
      if (!cell) return;
      latest.current?.onInteract?.();
      if (cell.isState) latest.current?.onState?.(cell);
      else if (cell.members.length === 1) {
        latest.current?.onSelect?.(cell.members[0]);
        fly(cell.members[0], 1.8);
      }
      else if (camera.position.distanceTo(controls.target) > 1.55) {
        fly(cell, Math.max(1.4, camera.position.distanceTo(controls.target) * 0.58));
      } else latest.current?.onCluster?.(cell.members);
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    earthTexture(abort.signal).then(result => {
      if (disposed) { result.texture.dispose(); return; }
      texture = result.texture; earthMaterial.map = texture; earthMaterial.needsUpdate = true;
      if (result.brazil) {
        const outline = new THREE.LineSegments(own(brazilOutline(result.brazil)),
          own(new THREE.LineBasicMaterial({color: 0x63e8f4, transparent: true, opacity: 0.85})));
        scene.add(outline);
      }
      needsRender = true; setStatus("ready");
    }).catch(() => { if (!disposed) setStatus("error"); });
    function animate(time) {
      if (disposed) return;
      const delta = lastTime ? Math.min(0.05, (time - lastTime) / 1000) : 0;
      lastTime = time;
      if (!visible) { frame = requestAnimationFrame(animate); return; }
      if (flight) {
        needsRender = true;
        const t = Math.min(1, (time - flight.start) / 850);
        const ease = t * t * (3 - 2 * t);
        const rotation = new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), flight.rotation, ease);
        controls.target.lerpVectors(flight.target, flight.toTarget, ease);
        camera.position.copy(flight.from).applyQuaternion(rotation)
          .multiplyScalar(THREE.MathUtils.lerp(flight.distance, flight.toDistance, ease)).add(controls.target);
        if (t === 1) { flight = null; rebuild(); }
      } else {
        controls.target.clampLength(0, 0.5);
        if (controls.update(delta)) needsRender = true;
        const band = Math.round(camera.position.distanceTo(controls.target) * 12);
        if (band !== lastBand) rebuild();
      }
      if (needsRender) {
        camera.lookAt(controls.target);
        renderer.render(scene, camera);
        needsRender = false;
      }
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      disposed = true; abort.abort(); cancelAnimationFrame(frame); observer.disconnect(); visibility.disconnect();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      controls.removeEventListener("start", start); controls.removeEventListener("end", rebuild);
      controls.dispose(); clearInstances(); resources.forEach(r => r.dispose()); texture?.dispose(); heatTexture?.dispose();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); sceneRef.current = null;
    };
  }, []);

  return <div className="globe-scene" ref={host} aria-label="Interactive three-dimensional Earth with Brazilian revenue locations">
    {status === "loading" && <div className="globe-status" role="status"><span className="spinner"/> Loading Earth…</div>}
    {status === "error" && <div className="globe-status" role="alert">The 3D globe is unavailable. Try the flat map view.</div>}
  </div>;
});
export default GlobeScene;
