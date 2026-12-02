"""Small geometry helpers (stdlib only). Coordinates are (lon, lat)."""
import math

R = 6371008.8


def ring_area_km2(ring):
    """Approximate area of a lon/lat ring in km2 (equirectangular around centroid lat)."""
    if len(ring) < 3:
        return 0.0
    lat0 = sum(p[1] for p in ring) / len(ring)
    kx = math.cos(math.radians(lat0)) * math.pi / 180 * R / 1000
    ky = math.pi / 180 * R / 1000
    a = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % len(ring)]
        a += x1 * kx * y2 * ky - x2 * kx * y1 * ky
    return abs(a) / 2


def poly_area_km2(poly):
    return max(0.0, ring_area_km2(poly[0]) - sum(ring_area_km2(h) for h in poly[1:]))


def pip(pt, ring):
    x, y = pt
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def in_poly(pt, poly):
    return pip(pt, poly[0]) and not any(pip(pt, h) for h in poly[1:])


def in_multi(pt, mp):
    return any(in_poly(pt, p) for p in mp)


def centroid(ring):
    a = cx = cy = 0.0
    for i in range(len(ring)):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % len(ring)]
        c = x1 * y2 - x2 * y1
        a += c
        cx += (x1 + x2) * c
        cy += (y1 + y2) * c
    if abs(a) < 1e-14:
        return ring[0]
    return (cx / (3 * a), cy / (3 * a))


def simplify(pts, eps):
    """Douglas-Peucker on a list of (x,y); eps in degrees."""
    if len(pts) < 4:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        md, mi = 0.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if L == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
                d = math.hypot(px - ax - t * dx, py - ay - t * dy)
            if d > md:
                md, mi = d, i
        if md > eps and mi > 0:
            keep[mi] = True
            stack += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]


def _key(p):
    return (round(p[0], 7), round(p[1], 7))


def assemble(ways):
    """Join way point lists into closed rings."""
    ways = [list(w) for w in ways if len(w) > 1]
    rings = []
    while ways:
        cur = ways.pop()
        progress = True
        while progress and _key(cur[0]) != _key(cur[-1]):
            progress = False
            for i, w in enumerate(ways):
                if _key(w[0]) == _key(cur[-1]):
                    cur += w[1:]
                elif _key(w[-1]) == _key(cur[-1]):
                    cur += w[::-1][1:]
                elif _key(w[-1]) == _key(cur[0]):
                    cur = w[:-1] + cur
                elif _key(w[0]) == _key(cur[0]):
                    cur = w[::-1][:-1] + cur
                else:
                    continue
                ways.pop(i)
                progress = True
                break
        if _key(cur[0]) == _key(cur[-1]) and len(cur) >= 4:
            rings.append(cur)
    return rings


def element_polygons(el):
    """OSM element (out geom) -> list of polygons [outer, holes...]."""
    if el["type"] == "way":
        g = [(p["lon"], p["lat"]) for p in el.get("geometry", [])]
        if len(g) >= 4 and _key(g[0]) == _key(g[-1]):
            return [[g]]
        return []
    outers, inners = [], []
    for m in el.get("members", []):
        if m["type"] != "way" or "geometry" not in m:
            continue
        g = [(p["lon"], p["lat"]) for p in m["geometry"]]
        (inners if m.get("role") == "inner" else outers).append(g)
    o = assemble(outers)
    i = assemble(inners)
    polys = [[r] for r in o]
    for h in i:
        c = centroid(h)
        for p in polys:
            if pip(c, p[0]):
                p.append(h)
                break
    return polys


def hav_m(a, b):
    la1, la2 = math.radians(a[1]), math.radians(b[1])
    dl = math.radians(b[0] - a[0])
    dp = la2 - la1
    h = math.sin(dp / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))
