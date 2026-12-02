"""Download OSM extracts for Warsaw from Overpass (cached in cache/)."""
from .net import overpass

AREA = '[out:json][timeout:180];area["name"="Warszawa"]["admin_level"="6"]->.w;'

Q = {
    "districts": AREA + 'rel(area.w)["boundary"="administrative"]["admin_level"="9"];out geom;',
    "city": AREA + 'rel(area.w)["boundary"="administrative"]["admin_level"="6"]["name"="Warszawa"];out geom;',
    "water": AREA + '(way(area.w)["natural"="water"];rel(area.w)["natural"="water"];way(area.w)["waterway"="riverbank"];rel(area.w)["waterway"="riverbank"];);out geom;',
    "river": AREA + 'way(area.w)["waterway"="river"]["name"="Wisła"];out geom;',
    "parks": AREA + '(way(area.w)["leisure"="park"];rel(area.w)["leisure"="park"];way(area.w)["landuse"="forest"];rel(area.w)["landuse"="forest"];way(area.w)["natural"="wood"];rel(area.w)["natural"="wood"];way(area.w)["leisure"="nature_reserve"];rel(area.w)["leisure"="nature_reserve"];);out geom;',
    "built": AREA + '(way(area.w)["landuse"~"^(residential|commercial|industrial|retail)$"];rel(area.w)["landuse"~"^(residential|commercial|industrial|retail)$"];);out geom;',
    "schools": AREA + 'nwr(area.w)["amenity"="school"];out center tags;',
    "unis": AREA + 'nwr(area.w)["amenity"="university"];out center tags;',
    "bus": AREA + 'node(area.w)["highway"="bus_stop"];out skel;',
    "tram": AREA + 'node(area.w)["railway"="tram_stop"];out skel;',
    "metro": AREA + 'node(area.w)["railway"="station"]["station"="subway"];out center tags;',
    "places": AREA + 'node(area.w)["place"~"^(suburb|neighbourhood|quarter)$"]["name"];out center tags;',
    "bridges": AREA + 'way(area.w)["bridge"="yes"]["name"~"^(Most|Wiadukt|Trasa)"];out geom tags;',
    "landmarks": AREA + 'nwr(area.w)["name"~"^(Zamek Królewski w Warszawie|Łazienki Królewskie|Pałac w Wilanowie|Pałac Kultury i Nauki|Stadion Narodowy|PGE Narodowy|Muzeum Powstania Warszawskiego|Kopiec Powstania Warszawskiego|Kolumna Zygmunta|Barbakan|Rynek Starego Miasta|Syrenka|Syrenka Warszawska|Pomnik Syreny|Centrum Nauki Kopernik|Pałac Prezydencki|Pałac w Wilanowie|Muzeum Narodowe w Warszawie|Muzeum Historii Żydów Polskich Polin|Wilanów Park|Ogród Saski|Plac Zamkowy|Cytadela Warszawska|Rondo Dmowskiego|Stare Miasto)$"];out center tags;',
    "stare_miasto": AREA + 'nwr(area.w)["name"="Stare Miasto"];out center tags;',
    "green_misc": AREA + 'nwr(area.w)["name"~"^(Łazienki Królewskie|Park Łazienkowski|Pole Mokotowskie|Park Skaryszewski|Park Praski)$"];out center tags;',
}


def fetch_all():
    out = {}
    for k, q in Q.items():
        print("overpass", k, flush=True)
        out[k] = overpass(q)["elements"]
        print("  ->", len(out[k]))
    return out
