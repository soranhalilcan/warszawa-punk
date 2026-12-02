const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let lang = "pl"; try { lang = localStorage.getItem("lang") || "pl"; } catch (e) {}
const T = {
  pl: { h: "Źródła danych", back: "← Mapa", intro: "Każda liczba i kształt na mapie pochodzi z publicznych, bezpłatnych źródeł bez klucza API. Poniżej wydawca, licencja, rok i to, co dane zasilają.",
    pub: "Wydawca", lic: "Licencja", yr: "Rok", feeds: "Zasila", gh: "Luki w danych", ch: "Dane o miastach (BDL, cała Warszawa)", lh: "Licencja projektu i pochodzenie",
    licfile: "LICENSE.txt: licencja MIT i licencje czcionek (OFL)", licp: "Projekt jest oparty na układzie potoku danych projektów pol-civ (Jarek Tkaczyk) i usaciv (Andrej Karpathy), oba na licencji MIT. Zawiadomienie o prawach autorskich znajduje się w pliku LICENSE. Wygląd, dane i kod mapy Warszawy są nowe.",
    gaps: ["Wiek: na poziomie dzielnic mamy tylko wskaźnik obciążenia demograficznego; odsetek 65+ i 0-14 dla wszystkich dzielnic nie jest dostępny bez klucza.", "Dochody i wynagrodzenia: tylko dla całego miasta (BDL); GUS nie publikuje ich według dzielnic.", "Mieszkania: dla dzielnic mamy mieszkania oddane w 2021 r. i ich średnią powierzchnię, nie zasób mieszkaniowy.", "Portal dane.um.warszawa.pl: API wymaga klucza, więc nie jest użyte.", "Udział zieleni i zabudowy z OSM jest przybliżony (przypisanie obiektów do dzielnic według środka)."], unit: "Jednostka", series: "Seria" },
  en: { h: "Data sources", back: "← Map", intro: "Every number and shape on the map comes from public sources that need no API key. Below: publisher, licence, year and what each one feeds.",
    pub: "Publisher", lic: "Licence", yr: "Year", feeds: "Feeds", gh: "Gaps", ch: "City-level series (BDL, whole of Warsaw)", lh: "Project licence and origin",
    licfile: "LICENSE.txt: MIT licence and font licences (OFL)", licp: "The project starts from the pipeline layout of pol-civ (Jarek Tkaczyk) and usaciv (Andrej Karpathy), both MIT-licensed. The copyright notice is in the LICENSE file. The look, data and code of the Warsaw map are new.",
    gaps: ["Age: at district level only the dependency ratio is available; 65+ and 0-14 shares for all districts need data not reachable without a key.", "Income and wages: city level only (BDL); GUS does not publish them by district.", "Housing: districts show dwellings completed in 2021 and their average size, not the housing stock.", "dane.um.warszawa.pl: its API needs a key, so it is not used.", "OSM green and built-up shares are approximate (objects assigned to districts by centre point)."], unit: "Unit", series: "Series" },
};
const [S, M] = await Promise.all([fetch("data/sources.json").then((r) => r.json()), fetch("data/map.json").then((r) => r.json())]);
function render() {
  const t = T[lang], $ = (s) => document.querySelector(s);
  document.documentElement.lang = lang; $("#h").textContent = t.h; $("#intro").textContent = t.intro; $("#back").textContent = t.back; $("#lang").textContent = lang === "pl" ? "EN" : "PL";
  $("#gh").textContent = t.gh; $("#ch").textContent = t.ch; $("#lh").textContent = t.lh; $("#lic").textContent = t.licp; $("#licfile").textContent = t.licfile; document.title = lang === "pl" ? "Warszawa Punk — mapa Warszawy: źródła danych i licencje" : "Warszawa Punk — Warsaw map: data sources and licences";
  $("#list").innerHTML = ""; for (const s of S) {
    const d = document.createElement("div"); d.className = "src";
    d.innerHTML = `<h3></h3><div class="meta"><span>${t.pub}: <b></b></span><span>${t.lic}: <b></b></span><span>${t.yr}: <b></b></span></div><p class="f"></p><p class="n" style="color:var(--dim)"></p><a></a>`;
    d.querySelector("h3").textContent = (lang === "pl" ? s.name_pl : s.name_en); const b = d.querySelectorAll("b"); b[0].textContent = s.publisher; b[1].textContent = lang === "pl" ? s.licence_pl : s.licence_en; b[2].textContent = lang === "pl" ? s.year_pl : s.year_en;
    d.querySelector(".f").textContent = (lang === "pl" ? s.feeds_pl : s.feeds_en); d.querySelector(".n").textContent = lang === "pl" ? s.note_pl : s.note_en;
    const a = d.querySelector("a"); if (/^https?:\/\//i.test(s.url)) a.href = s.url; a.textContent = s.url; $("#list").appendChild(d);
  }
  $("#gaps").innerHTML = t.gaps.map((g) => `<li>${g}</li>`).join("");
  const rows = Object.values(M.bdl).map((o) => { const ys = Object.keys(o.values).sort(); return `<tr><td>${esc(lang === "pl" ? o.pl : o.en)}</td><td>${ys.map((y) => esc(y) + ": " + esc(o.values[y])).join(" · ")}</td><td>${esc(o.unit)}</td></tr>`; }).join("");
  $("#cities").innerHTML = `<tr><th>${t.series}</th><th>${t.yr}</th><th>${t.unit}</th></tr>` + rows;
}
document.querySelector("#lang").onclick = () => { lang = lang === "pl" ? "en" : "pl"; try { localStorage.setItem("lang", lang); } catch (e) {} render(); };
render();
