"""District statistics and city-level BDL series."""
from .net import get_json

# Urzad Statystyczny w Warszawie, "Warszawa - tablice przegladowe" (2022 ed.), section II
# "Wazniejsze dane o dzielnicach m.st. Warszawy w 2021 r." (state 31 Dec 2021, completions in 2021).
# Transcribed from the published PDF; row sums checked against the city totals
# (population 1863.1k, registered unemployed 24,132, completed dwellings 18,528).
# keys: pop (thousand), dep (non-working per 100 working-age), dw (dwellings completed 2021),
# dwpk (per 1000 pop), m2 (avg usable area of completed dwellings), unemp (registered unemployed),
# unk (per 1000 working-age), jobs (employed by workplace per 1000 pop), green (m2 parks/lawns/estate green per resident)
DISTRICTS = {
    "Bemowo": dict(pop=129.2, dep=73, dw=852, dwpk=6.6, m2=64.6, unemp=1311, unk=17.5, jobs=192, green=14.7),
    "Białołęka": dict(pop=153.1, dep=57, dw=3840, dwpk=25.3, m2=59.3, unemp=1467, unk=15.0, jobs=194, green=8.9),
    "Bielany": dict(pop=133.5, dep=72, dw=503, dwpk=3.7, m2=67.7, unemp=1736, unk=22.4, jobs=173, green=14.4),
    "Mokotów": dict(pop=225.9, dep=69, dw=2080, dwpk=9.2, m2=63.4, unemp=2612, unk=19.5, jobs=754, green=26.6),
    "Ochota": dict(pop=81.0, dep=64, dw=143, dwpk=1.8, m2=59.8, unemp=1017, unk=20.6, jobs=1004, green=34.3),
    "Praga-Południe": dict(pop=186.8, dep=69, dw=2479, dwpk=13.3, m2=53.5, unemp=3168, unk=28.6, jobs=289, green=18.2),
    "Praga-Północ": dict(pop=60.9, dep=62, dw=291, dwpk=4.8, m2=41.1, unemp=1582, unk=42.0, jobs=475, green=14.5),
    "Rembertów": dict(pop=24.7, dep=70, dw=318, dwpk=12.8, m2=67.8, unemp=377, unk=26.0, jobs=191, green=1.0),
    "Śródmieście": dict(pop=102.0, dep=70, dw=317, dwpk=3.1, m2=66.1, unemp=1510, unk=25.2, jobs=2595, green=27.7),
    "Targówek": dict(pop=124.2, dep=71, dw=913, dwpk=7.3, m2=54.9, unemp=2084, unk=28.6, jobs=213, green=16.2),
    "Ursus": dict(pop=67.4, dep=61, dw=1807, dwpk=27.0, m2=57.5, unemp=730, unk=17.4, jobs=171, green=12.9),
    "Ursynów": dict(pop=151.4, dep=74, dw=591, dwpk=3.9, m2=68.2, unemp=1360, unk=15.6, jobs=340, green=20.4),
    "Wawer": dict(pop=86.4, dep=74, dw=1029, dwpk=12.0, m2=110.2, unemp=1071, unk=21.6, jobs=248, green=2.2),
    "Wesoła": dict(pop=26.4, dep=72, dw=216, dwpk=8.2, m2=102.7, unemp=326, unk=21.2, jobs=147, green=6.4),
    "Wilanów": dict(pop=51.2, dep=66, dw=602, dwpk=11.9, m2=117.3, unemp=319, unk=10.3, jobs=294, green=23.3),
    "Włochy": dict(pop=49.3, dep=60, dw=389, dwpk=7.9, m2=63.2, unemp=548, unk=17.8, jobs=1359, green=33.1),
    "Wola": dict(pop=151.2, dep=58, dw=1836, dwpk=12.2, m2=58.8, unemp=2321, unk=24.3, jobs=736, green=14.5),
    "Żoliborz": dict(pop=58.6, dep=62, dw=322, dwpk=5.7, m2=69.5, unemp=593, unk=16.4, jobs=339, green=22.1),
}
CITY_2021 = dict(pop=1863.1, dep=67, dw=18528, dwpk=10.0, m2=64.8, unemp=24132, unk=21.6, jobs=542, green=18.1)

BDL = "https://bdl.stat.gov.pl/api/v1"
UNIT = "071412865000"  # powiat m. st. Warszawa
VARS = {
    "population": (72305, "Ludność ogółem", "Population", "osoby"),
    "density": (60559, "Ludność na 1 km²", "People per km²", "os./km²"),
    "wage": (64428, "Przeciętne miesięczne wynagrodzenie brutto", "Average gross monthly wage", "zł"),
    "unemployment": (60270, "Stopa bezrobocia rejestrowanego", "Registered unemployment rate", "%"),
    "postwork": (60565, "Ludność w wieku poprodukcyjnym", "Population of post-working age", "%"),
    "firms": (60530, "Podmioty REGON na 10 tys. ludności", "REGON entities per 10,000 people", ""),
}


def bdl_city():
    out = {}
    for k, (vid, pl, en, unit) in VARS.items():
        url = f"{BDL}/data/by-unit/{UNIT}?var-id={vid}&lang=pl&format=json&year=2015&year=2017&year=2019&year=2021&year=2022&year=2023&year=2024"
        d = get_json(url)
        vals = {v["year"]: v["val"] for r in d.get("results", []) for v in r["values"] if v["val"] is not None}
        out[k] = dict(id=vid, pl=pl, en=en, unit=unit, values=vals)
    return out
