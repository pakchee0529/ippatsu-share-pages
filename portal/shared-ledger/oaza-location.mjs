let boundaries;

async function loadBoundaries() {
  const response = await fetch(new URL('oaza-boundaries-2020.json', import.meta.url));
  if (!response.ok) throw new Error('所在地の境界データを取得できません');
  return response.json();
}

function pointsForCard(card, source) {
  const geoId = card.querySelector('[data-two-json]')?.dataset.twoJson;
  if (geoId) {
    const {a, b} = JSON.parse(source.getElementById(geoId)?.textContent || '{}');
    return [a, b].map(p => p && [p.lng, p.lat]);
  }
  const href = card.querySelector('a.btn-map-single')?.getAttribute('href');
  if (!href) return [];
  const url = new URL(href);
  if (url.origin !== 'https://www.google.com' || url.pathname !== '/maps') return [];
  const coordinates = url.searchParams.get('q')?.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
  return coordinates ? [[Number(coordinates[2]), Number(coordinates[1])]] : [];
}

function inRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export function matchOaza(point, records) {
  if (!point?.every(Number.isFinite)) return null;
  const [x, y] = point;
  const names = new Set();
  for (const [name, [west, south, east, north], polygons] of records) {
    if (x < west || x > east || y < south || y > north) continue;
    if (polygons.some(([outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole)))) names.add(name);
  }
  return names.size === 1 ? [...names][0] : null;
}

export async function resolveLocation(card, source) {
  try {
    const points = pointsForCard(card, source);
    if (!points.length) return '未確認';
    boundaries ??= loadBoundaries().catch(error => { boundaries = undefined; throw error; });
    const records = await boundaries;
    const matches = points.map(point => matchOaza(point, records));
    const names = [...new Set(matches.filter(Boolean))];
    if (!names.length) return '未確認';
    return names.join('／') + (matches.length < 2 || matches.some(name => !name) ? '（確認できた地点）' : '');
  } catch {
    return '未確認';
  }
}
