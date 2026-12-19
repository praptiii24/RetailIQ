import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clusterLocations, searchLocations } from "../components/geographic-utils.mjs";

const coordinates = JSON.parse(readFileSync(new URL("../../backend/city_coordinates.json", import.meta.url)));
const locations = Object.entries(coordinates).map(([key, [latitude, longitude]]) => {
  const [city, state] = key.split("|");
  return {city, state, latitude, longitude};
});
function projectAt(zoom) {
  const scale = 256 * 2 ** zoom;
  return ({latitude, longitude}) => {
    const sin = Math.sin(latitude * Math.PI / 180);
    return {x: (longitude + 180) / 360 * scale,
      y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale};
  };
}
test("real coordinate records remain represented as clusters split with zoom", () => {
  const bounds = {min: {x: 0, y: 0}, max: {x: Infinity, y: Infinity}};
  const low = clusterLocations(locations, projectAt(3), bounds);
  const high = clusterLocations(locations, projectAt(14), bounds);
  assert.equal(low.reduce((sum, cell) => sum + cell.members.length, 0), locations.length);
  assert.equal(high.reduce((sum, cell) => sum + cell.members.length, 0), locations.length);
  assert.ok(high.length > low.length);
});
test("city and state search handles accents and abbreviations", () => {
  const sp = searchLocations(locations, "São Paulo SP");
  assert.ok(sp.some(l => l.city === "sao paulo" && l.state === "SP"));
  assert.ok(searchLocations(locations, "Rio de Janeiro RJ").some(l => l.city === "rio de janeiro"));
  assert.equal(searchLocations(locations, "").length, 0);
});

import { groupCities, groupStates } from "../components/globe-math.mjs";
test("globe groups retain every coordinate and split as the camera approaches", () => {
  // Coordinate representatives come from the checked-in Olist lookup.
  const rows = locations.map(city => ({...city, total_sales: 0}));
  const far = groupCities(rows, 3.8, null, l => l.city + l.state);
  const near = groupCities(rows, 1.3, null, l => l.city + l.state);
  assert.equal(far.reduce((n, g) => n + g.members.length, 0), rows.length);
  assert.equal(near.reduce((n, g) => n + g.members.length, 0), rows.length);
  assert.ok(near.length > far.length);
});
test("state groups partition city records and anchor at a member city", () => {
  const rows = locations.map(city => ({...city, total_sales: 0, total_customers: 0, total_orders: 0}));
  const states = groupStates(rows);
  assert.equal(states.reduce((n, s) => n + s.members.length, 0), rows.length);
  assert.ok(states.every(s => s.members.includes(s.anchor) && s.anchor.state === s.state));
});
