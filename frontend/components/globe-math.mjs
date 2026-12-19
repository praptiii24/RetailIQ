export function groupCities(locations, distance, selectedKey, keyOf) {
  // Angular cells shrink as the camera approaches Earth. Each city belongs to
  // exactly one cell; the displayed value is the sum of its members' revenue.
  const size = Math.max(0.025, 0.48 * Math.pow(Math.max(0.05, distance - 1), 1.5));
  const cells = new Map();
  for (const city of locations) {
    if (keyOf(city) === selectedKey) continue;
    const key = Math.floor((city.latitude + 90) / size) + ":" + Math.floor((city.longitude + 180) / size);
    let cell = cells.get(key);
    if (!cell) {
      cell = {members: [], latitude: 0, longitude: 0, revenue: 0};
      cells.set(key, cell);
    }
    cell.members.push(city);
    cell.latitude += city.latitude;
    cell.longitude += city.longitude;
    cell.revenue += city.total_sales;
  }
  return Array.from(cells.values(), cell => ({
    ...cell, latitude: cell.latitude / cell.members.length, longitude: cell.longitude / cell.members.length,
  }));
}

export function groupStates(locations) {
  const states = new Map();
  for (const city of locations) {
    let state = states.get(city.state);
    if (!state) {
      state = {state: city.state, members: [], revenue: 0, customers: 0, orders: 0, anchor: city};
      states.set(city.state, state);
    }
    state.members.push(city);
    state.revenue += city.total_sales;
    state.customers += city.total_customers;
    state.orders += city.total_orders;
    if (city.total_sales > state.anchor.total_sales) state.anchor = city;
  }
  return Array.from(states.values(), state => ({
    ...state, latitude: state.anchor.latitude, longitude: state.anchor.longitude, isState: true,
  }));
}
