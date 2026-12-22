export const W = 2400,
  H = 1450
export type Point = { x: number; y: number }
export const pt = (x: number, y: number): Point => ({ x, y })
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const rooms = [
  'Room 404',
  'Room 405',
  'Room 406',
  'Washroom',
  'Common room',
  'Warden’s office',
  'Corridor',
  'Hostel exit',
]
export const zone = ({ x, y }: Point) =>
  y < 635 ? Math.floor(x / 800) : y > 915 ? 3 + Math.floor(x / 800) : x > 2190 ? 7 : 6
export const spawn = pt(375, 377)
export const destinations = {
  home: pt(404, 342),
  game: pt(1310, 357),
  nap: pt(1090, 288),
  gym: pt(1910, 375),
  sinks: pt(340, 1180),
  carrom: pt(1120, 1130),
  sofa: pt(1395, 1160),
  office: pt(2000, 1170),
  hall: pt(935, 770),
  stairs: pt(2245, 784),
}
export type Destination = keyof typeof destinations
export const site = (label: string, x: number, y: number, ax: number, ay: number) => ({
  label,
  x,
  y,
  approach: pt(ax, ay),
})
export const sites = {
  bag: site('Backpack', 218, 467, 279, 485),
  table: site('Study desk', 623, 201, 506, 245),
  bed: site('Pillow', 141, 227, 262, 235),
  gameDesk: site('Gaming desk', 1430, 194, 1310, 264),
  bunk: site('Sleepy bunk', 980, 218, 1064, 233),
  trunk: site('Kit bag', 1825, 458, 1900, 486),
  locker: site('Cupboard', 2290, 438, 2198, 470),
  basin: site('Washbasin', 117, 1160, 218, 1160),
  bucket: site('Blue bucket', 625, 1334, 548, 1330),
  couch: site('Sofa cushions', 960, 1162, 1072, 1162),
  board: site('Carrom board', 1240, 1258, 1235, 1164),
  files: site('Lost & found', 1742, 1310, 1845, 1300),
  warden: site('The Warden', 2190, 1185, 2075, 1162),
  bell: site('Mess bell', 1520, 728, 1518, 795),
  exit: site('Leave for class', 2350, 773, 2292, 773),
}
export type Site = keyof typeof sites
export type Hideout = Exclude<Site, 'warden' | 'bell' | 'exit'>
export const hideouts = Object.keys(sites).slice(0, -3) as Hideout[]

// Normalized rectangles use the same logical coordinates as the illustrated floor.
type Rect = [number, number, number, number]
export const collision: Rect[] = []
function block(x: number, y: number, r: number, b: number) {
  collision.push([x / W, y / H, r / W, b / H])
}
block(0, 0, W, 156)
block(0, 0, 36, H)
block(W - 36, 0, W, H)
block(0, 1411, W, H)
for (const x of [0, 800, 1600]) {
  for (const [y, b] of [
    [598, 683],
    [869, 993],
  ]) {
    block(x, y, x + 308, b)
    block(x + 492, y, x + 800, b)
  }
  if (x) {
    block(x - 17, 0, x + 17, 605)
    block(x - 17, 900, x + 17, H)
  }
  block(x + 62, 144, x + 235, 418) // bed
  block(x + 490, 141, x + 746, 221) // desk
  block(x + 553, 215, x + 655, 297) // chair
  block(x + 651, 369, x + 754, 520) // wardrobe
  block(x + 183, 424, x + 247, 487) // bag
  block(x + 61, 500, x + 147, 577) // large pot
  block(x + 264, 147, x + 333, 210) // bedside table
}
block(45, 1000, 159, 1332)
block(580, 994, 777, 1222)
block(585, 1299, 669, 1376)
block(851, 1028, 1012, 1338)
block(1151, 1210, 1325, 1375)
block(1456, 1028, 1550, 1338)
block(1060, 1332, 1115, 1392)
block(1661, 1259, 1795, 1376)
block(1654, 994, 1777, 1157)
block(2110, 1132, 2323, 1269)
block(2240, 1304, 2330, 1395)
block(1485, 679, 1555, 734)
block(56, 683, 146, 756)
const worldBoxes = collision.map(([x, y, r, b]) => [x * W, y * H, r * W, b * H])
export function clear(x: number, y: number, radius = 16) {
  return !worldBoxes.some(
    ([l, t, r, b]) => x > l - radius && x < r + radius && y > t - radius && y < b + radius,
  )
}
export function move(p: Point, dx: number, dy: number) {
  const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 7)
  for (let i = 0; i < n; i++) {
    if (clear(p.x + dx / n, p.y)) p.x += dx / n
    if (clear(p.x, p.y + dy / n)) p.y += dy / n
  }
}
export function visible(a: Point, b: Point, radius = 16) {
  // Clip the segment against expanded obstacles so a shortcut cannot cut a corner.
  const dx = b.x - a.x,
    dy = b.y - a.y
  return !worldBoxes.some(([l, t, r, bottom]) => {
    if (
      Math.max(a.x, b.x) <= l - radius ||
      Math.min(a.x, b.x) >= r + radius ||
      Math.max(a.y, b.y) <= t - radius ||
      Math.min(a.y, b.y) >= bottom + radius
    )
      return false
    if (!dx || !dy) return true
    const x1 = (l - radius - a.x) / dx,
      x2 = (r + radius - a.x) / dx
    const y1 = (t - radius - a.y) / dy,
      y2 = (bottom + radius - a.y) / dy
    return (
      Math.max(0, Math.min(x1, x2), Math.min(y1, y2)) < Math.min(1, Math.max(x1, x2), Math.max(y1, y2))
    )
  })
}
// BFS on a cached 20px navigation mesh; simplify straight segments for natural walks.
const nodes = new Map<number, Point>()
for (let x = 40; x < W; x += 20)
  for (let y = 160; y < H; y += 20) if (clear(x, y, 18)) nodes.set(x + y * W, pt(x, y))
function closest(p: Point) {
  let best = Infinity,
    id = -1
  for (const [i, n] of nodes) {
    if (Math.abs(n.x - p.x) > 50 || Math.abs(n.y - p.y) > 50) continue
    const d = dist(n, p)
    if (d < best && visible(p, n)) {
      best = d
      id = i
    }
  }
  return id
}
export function route(start: Point, end: Point): Point[] {
  if (visible(start, end)) return [end]
  const from = closest(start),
    to = closest(end)
  if (from < 0 || to < 0) return []
  const prev = new Map([[from, -1]]),
    q = [from]
  for (let i = 0; i < q.length && !prev.has(to); i++) {
    for (const d of [20, -20, 20 * W, -20 * W]) {
      const next = q[i] + d
      if (nodes.has(next) && !prev.has(next)) {
        q.push(next)
        prev.set(next, q[i])
      }
    }
  }
  if (!prev.has(to)) return []
  const path = [end]
  for (let i = to; i !== -1; i = prev.get(i)!) path.push(nodes.get(i)!)
  const out: Point[] = []
  let a = start
  for (let i = path.length - 1; i >= 0; i--) {
    if (i && visible(a, path[i - 1])) continue
    out.push((a = path[i]))
  }
  return out
}
