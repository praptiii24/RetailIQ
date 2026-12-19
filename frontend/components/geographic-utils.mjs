// Screen-space clustering keeps nearby city representatives legible at each zoom.
export function clusterLocations(locations, project, bounds, cellSize = 48) {
  const cells = new Map();
  for (const location of locations) {
    const point = project(location);
    if (point.x < bounds.min.x || point.x > bounds.max.x ||
        point.y < bounds.min.y || point.y > bounds.max.y) continue;
    const key = Math.floor(point.x / cellSize) + ":" + Math.floor(point.y / cellSize);
    let cell = cells.get(key);
    if (!cell) {
      cell = {members: [], x: 0, y: 0};
      cells.set(key, cell);
    }
    cell.members.push(location);
    cell.x += point.x;
    cell.y += point.y;
  }
  return Array.from(cells.values(), cell => ({
    members: cell.members, x: cell.x / cell.members.length, y: cell.y / cell.members.length,
  }));
}

export const normalizeSearch = value => String(value ?? "").normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export const stateNames = {
  AC:"Acre", AL:"Alagoas", AP:"Amapá", AM:"Amazonas", BA:"Bahia", CE:"Ceará",
  DF:"Distrito Federal", ES:"Espírito Santo", GO:"Goiás", MA:"Maranhão",
  MT:"Mato Grosso", MS:"Mato Grosso do Sul", MG:"Minas Gerais", PA:"Pará",
  PB:"Paraíba", PR:"Paraná", PE:"Pernambuco", PI:"Piauí", RJ:"Rio de Janeiro",
  RN:"Rio Grande do Norte", RS:"Rio Grande do Sul", RO:"Rondônia", RR:"Roraima",
  SC:"Santa Catarina", SP:"São Paulo", SE:"Sergipe", TO:"Tocantins",
};

export function searchLocations(locations, query) {
  const tokens = normalizeSearch(query).split(" ").filter(Boolean);
  if (!tokens.length) return [];
  return locations.filter(location => {
    const text = normalizeSearch([location.city, location.state, stateNames[location.state]].join(" "));
    return tokens.every(token => text.split(" ").some(word => word.startsWith(token)));
  });
}

export const locationKey = location => JSON.stringify([location.city, location.state]);
