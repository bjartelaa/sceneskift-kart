// Turen gjennom modellkartet: hele kartet først, så hver del (data, forutsetninger, modell, resultat).
// Hver del starter med en oversikt over lappene sine, og zoomer så inn på én lapp om gangen.
// Tavla ligger i en ramme (tavla.html?tur) og får beskjed om hvilke lapper som skal i fokus.
// På de dype stegene blir kortet til venstre bredt og kartet smalt, så tabellene får plass.
// Forutsetninger, Modellen, Kontantstrøm og Resultat (kort40) har forklaringen på 40 % av bredden og kartet på resten (tilbakemelding nr 27, 32 og 33).
window.TUR = (() => {
  const { G, D, node, verdi, nb, kr, pst, rammeKr, html, kortTittel, liten, linjer, kort, LAPP } = window.DETALJER;
  const ramme = document.getElementById("tur-kart");
  if (!ramme) return null;
  const lysbilde = ramme.closest(".lysbilde");
  const tittelEl = document.getElementById("tur-tittel");
  const tekstEl = document.getElementById("tur-tekst");
  const kortEl = document.getElementById("tur-kort");
  const notatEl = document.getElementById("tur-notat");
  const akter = [...document.querySelectorAll("#akter li")];

  const DATA = ["raa_ordrer", "raa_oppgjor", "ordrer_renset", "oppgjor", "avstemming"];
  const FORUTSETNINGER = ["scenario", "grunnlag", "salg", "pakke", "avtale_a", "avtale_b", "avtale_c", "finans"];

  // Modellen i fire lapper, vist som en kjede med C som eksempel
  function modellflyt() {
    const { lag } = window.DETALJER;
    const saldo = G.saldo.C, mnd = G.saldo.maaneder;
    const nvC = node("nv").scenarioer.rader.find(r => r.handling === "C").verdier[0];
    const laveste = Math.min(...saldo), iLav = saldo.indexOf(laveste);
    const steg = (lapp, hva, tall, cls = "") => {
      const d = html("div", "mf-steg " + cls);
      d.append(html("p", "mf-lapp", lapp), html("p", "mf-hva", hva));
      if (tall) d.append(tall instanceof Node ? tall : html("p", "mf-tall", tall));
      return d;
    };
    // Saldo per måned som små søyler, laveste uthevet
    const W = 640, H = 90, topp = 6, hoy = Math.max(0, ...saldo), lav = Math.min(0, ...saldo);
    const svg = lag("svg", { class: "mf-saldo", viewBox: `0 0 ${W} ${H + 22}` });
    const bredde = W / saldo.length;
    const sy = v => topp + (hoy - v) / (hoy - lav) * (H - topp);
    const y0 = sy(0);
    saldo.forEach((v, i) => {
      svg.appendChild(lag("rect", { class: i === iLav ? "lav" : v < 0 ? "neg" : "pos", x: i * bredde + 6, width: bredde - 12, y: Math.min(sy(v), y0), height: Math.abs(sy(v) - y0) }));
      svg.appendChild(lag("text", { x: i * bredde + bredde / 2, y: H + 18, "text-anchor": "middle" }, mnd[i].startsWith("Før") ? "Start" : mnd[i].slice(0, 3)));
    });
    svg.appendChild(lag("line", { class: "null", x1: 0, x2: W, y1: y0, y2: y0 }));
    const to = html("div", "mf-to");
    to.append(
      steg("Nåverdi", "hver måned diskontert", kr(nvC), "slutt"),
      steg("Finansieringsbehov", `laveste saldo, ${mnd[iLav].toLowerCase()}`, kr(-laveste), "slutt"));
    const d = html("div", "mf");
    // Alternativ a: Konserter-steget viser én konsert regnet ut på én linje og bidraget fra alle tolv
    const konserterSteg = ALT === "a"
      ? steg("Konserter", "én konsert regnet ut, så alle tolv", kort(regnLinje(), bidragSoyler("C", true)))
      : steg("Konserter", "billetter inn, pakke og leie ut, per konsert", `${nb(saldo[saldo.length - 1])} kr netto for sesongen`);
    d.append(
      html("p", "mf-eksempel", "Eksempel: C, Skarvkaien"),
      konserterSteg,
      steg("Kontantstrøm", "betalingene i riktig måned, saldo måned for måned", svg),
      to);
    if (ALT === "a") d.classList.add("mf-alt-a");
    return d;
  }

  // Alternativer for overgangen fra forutsetningene til modellen (7.12, gruppa vil se valg før de bestemmer seg).
  // ?alt=a: 2.7 beholdes, Konserter-steget får regnestykket og bidraget per konsert
  // ?alt=b: nytt steg før 2.7, «Konserter: hva én konsert gir», med konsert 6 i C regnet ut og bidraget fra alle tolv
  // ?alt=c: nytt steg før 2.7 med Konserter-kortet fra tavla, uendret
  const ALT = new URLSearchParams(location.search).get("alt");
  const K = G.konserter;
  const k6 = K.find(k => k.konsert === "K06");
  const MND = G.saldo.maaneder.map(m => m.startsWith("Før") ? "før januar" : m.toLowerCase());
  const bidrag = (k, a) => k["oppgjor_" + a] - k.pakke1 - k.pakke2 - k["publikum_" + a] - (a === "A" ? k.leie_A : a === "C" ? k.leie_C : 0);
  const netto = verdi("salg", "billettpris") - verdi("salg", "billettgebyr");

  // Konsert 6 i C regnet ut, linje for linje, med måneden pengene går inn eller ut
  function regnestykke() {
    const pu = verdi("salg", "publikumsutgift");
    return linjer([
      [nb(k6.grunnlag), "vil kjøpe: salget i 2026 × etterspørselen (100 %)"],
      [nb(k6.billetter_C), `billetter: C har ${nb(verdi("avtale_c", "plasser_C"))} plasser, så ${nb(k6.grunnlag - k6.billetter_C)} får ikke plass`],
      ["× " + kr(netto), `billettpris ${kr(verdi("salg", "billettpris"))} minus ${kr(verdi("salg", "billettgebyr"))} i gebyr`],
      ["= " + kr(k6.oppgjor_C), `billettoppgjør, inn i ${MND[k6.mnd_oppgjor]}`, "sum"],
      ["- " + kr(k6.pakke1 + k6.pakke2), `pakken, halvparten i ${MND[k6.mnd_pakke1]} og resten i ${MND[k6.mnd]}`, "minus"],
      ["- " + kr(k6.publikum_C), `publikumsutgift, ${kr(pu)} × ${nb(k6.billetter_C)}, i ${MND[k6.mnd]}`, "minus"],
      ["- " + kr(k6.leie_C), `leie, ${pst(verdi("avtale_c", "C_andel"))} av oppgjøret, i ${MND[k6.mnd_leie_C]}`, "minus"],
      ["= " + kr(bidrag(k6, "C")), "bidrag fra konsert 6", "sum"],
    ]);
  }
  // Samme regnestykke på én linje (alternativ a)
  function regnLinje() {
    return html("p", "mf-regn",
      `Konsert 6: ${nb(k6.billetter_C)} billetter × ${kr(netto)} = ${nb(k6.oppgjor_C)} − pakke ${nb(k6.pakke1 + k6.pakke2)} − publikum ${nb(k6.publikum_C)} − leie ${nb(k6.leie_C)} = ${kr(bidrag(k6, "C"))}`);
  }
  // Bidraget fra hver av de tolv konsertene som søyler, konsert 6 uthevet, summen til høyre
  function bidragSoyler(a, liten = false) {
    const { lag } = window.DETALJER;
    const v = K.map(k => bidrag(k, a)), sum = v.reduce((s, x) => s + x, 0);
    const W = 640, H = liten ? 70 : 120, topp = 18, venstre = 0, sumB = 130;
    const hoy = Math.max(0, ...v), lav = Math.min(0, ...v);
    const svg = lag("svg", { class: "bidrag-soyler" + (liten ? " liten" : ""), viewBox: `0 0 ${W} ${H + 22}` });
    const b = (W - sumB - venstre) / v.length;
    const sy = x => topp + (hoy - x) / (hoy - lav) * (H - topp);
    const y0 = sy(0);
    v.forEach((x, i) => {
      const k6Merket = K[i] === k6;
      svg.appendChild(lag("rect", { class: (x < 0 ? "neg" : "pos") + (k6Merket ? " merket" : ""), x: venstre + i * b + 4, width: b - 8, y: Math.min(sy(x), y0), height: Math.max(1, Math.abs(sy(x) - y0)) }));
      svg.appendChild(lag("text", { x: venstre + i * b + b / 2, y: H + 18, "text-anchor": "middle", class: k6Merket ? "merket" : "" }, String(i + 1)));
    });
    svg.appendChild(lag("line", { class: "null", x1: 0, x2: W - sumB + 4, y1: y0, y2: y0 }));
    svg.appendChild(lag("text", { class: "sum-etikett", x: W, y: topp + 4, "text-anchor": "end" }, "Sum tolv"));
    svg.appendChild(lag("text", { class: "sum-tall", x: W, y: topp + (liten ? 30 : 34), "text-anchor": "end" }, kr(sum)));
    return svg;
  }

  const STEG = [
    // Oversikt
    { akt: -1, bred: true, tittel: "Slik henger modellen sammen", tekst: "Hver lapp er et ark eller en gruppe navngitte celler. Trådene er formler. Vi tar én del om gangen.",
      kart: null,
      kort: () => {
        const ul = html("ul", "tk-farger");
        for (const [farge, t] of [["#2e6bd9", "Data"], ["#f2be22", "Forutsetninger"], ["#e2477e", "Resultater"], ["#ee7a2c", "Usikkerhet"], ["#2c9d57", "Kontroller"]]) {
          const li = html("li", "", t);
          li.style.setProperty("--c", farge);
          ul.appendChild(li);
        }
        return kort(kortTittel("Slik leser du kartet"), ul, liten("Svart lapp er et ark. Hvit lapp er navngitte celler. Tykk tråd betyr mange formler."));
      },
      notat: ["Data til venstre, forutsetninger, modellen i midten, resultatene til høyre.", "Hver del: først oversikten, så lappene én for én."] },

    // DATA
    { akt: -1, alle: true, bred: true, tittel: "Veien fra data til råd", tekst: "Rådet til Maja bygger på billettene fra 2026. Vi følger tråden del for del.",
      kart: { vei: true },
      // Samme kart som oversikten. Bare linjen gjennom titlene kommer til (tilbakemelding nr 26 og 34, avklart med gruppa 17.11)
      kort: () => {
        const ol = html("ol", "tk-vei-deler");
        for (const [del, hva] of [["Data", "billettene fra 2026, renset og avstemt"], ["Forutsetninger", "salg, pris, pakke, salene, rente og ramme"],
          ["Modell", "konsertene, kontantstrømmen, nåverdi og behov"], ["Resultat", "alt samlet, og rådet til Maja"]]) {
          const li = html("li");
          li.append(html("b", "", del), html("span", "", hva));
          ol.appendChild(li);
        }
        return kort(ol);
      },
      notat: ["Veikartet for resten av turen.", "Lenken nederst til venstre åpner kartet i eget vindu, der man kan trykke på hver lapp."] },
    { akt: 0, tittel: "Data: fem lapper", tekst: "Billettsystemet gir to filer. Power Query renser dem, og Avstemming sjekker at de stemmer med hverandre.",
      kart: { fokus: DATA, hoved: [] },
      kort: () => kort(kortTittel("Lappene"), linjer([
        [nb(D.raa.rader) + " rader", "Rå_ordrer: ordreeksporten, urørt"],
        [D.oppgjor.rader.length + " rader", "Rå_oppgjør: ett oppgjør per konsert"],
        [nb(D.avstemming.sum[4]) + " rader", "Ordrer_renset: uten avbrutte og doble"],
        [D.oppgjor.rader.length + " rader", "Oppgjør: med riktige datatyper"],
        [`${D.avstemming.rader.filter(r => r[15] === "Stemmer").length} av ${D.avstemming.rader.length}`, "Avstemming: konserter som stemmer"],
      ])),
      notat: ["Rådataene ligger urørt. Alt annet bygger på dem.", "Vi går gjennom lappene én for én."] },
    { akt: 0, dyp: true, tittel: "Rensingen: 21 rader tas ut", tekst: "Power Query fjerner betalinger som ble avbrutt og rader som er ført to ganger. Refusjonene blir med.",
      kart: { fokus: ["raa_ordrer", "ordrer_renset"], hoved: ["ordrer_renset"] },
      kort: LAPP.ordrer_renset.kort,
      notat: ["Ordrefila er urørt: én rad er én transaksjon, ikke én billett.", "Avbrutte betalinger ga ingen penger, så de skal ikke telles.", "Duplikatene er identiske rader med samme transaksjonsnummer. Med dem ville konsert 8 hatt 14 billetter for mye."] },
    { akt: 0, dyp: true, tittel: "Fra billetter i ordrene til betalte billetter", tekst: "Etter rensingen trekker vi fra refusjoner og fribilletter. Det som står igjen, er billettene som ga inntekt.",
      kart: { fokus: ["raa_ordrer", "ordrer_renset"], hoved: ["ordrer_renset"] },
      kort: LAPP.raa_ordrer.kort,
      notat: ["Antall sier hvor mange billetter. Refusjoner har negativt antall og viser til ordren de gjelder.", "Refusjoner og fribilletter blir liggende i dataene. De trekkes fra når vi teller, de slettes ikke."] },
    { akt: 0, dyp: true, tittel: "Avstemming: ordrer mot oppgjør", tekst: "Betalte billetter fra ordrene sammenlignes med oppgjøret, konsert for konsert.",
      kart: { fokus: ["ordrer_renset", "oppgjor", "avstemming"], hoved: ["avstemming"] },
      kort: LAPP.avstemming.kort,
      notat: ["Elleve av tolv stemmer krone for krone.", "Avstemmingen viser at summene stemmer, ikke at hver enkelt ordre er riktig."] },

    // FORUTSETNINGER
    { akt: 1, kort40: true, tittel: "Forutsetninger: åtte lapper", tekst: "Alt modellen antar står på ett ark. Ingen tall er skrevet inn i formlene.",
      kart: { fokus: FORUTSETNINGER, hoved: [] },
      kort: () => {
        const l = linjer([
          ["Scenariovelger", `${D.scenarioer.rader.length} scenarioer, basis er valgt`],
          ["Grunnlag 2026", "hvilke tall 2027 bygger på: ordrene"],
          ["Salg og billett", `pris ${kr(verdi("salg", "billettpris"))}, gebyr og utgift per billett`],
          ["Pakke fra Rigg & Ro", `${kr(verdi("pakke", "pakkepris"))} per konsert`],
          ["A, B og C", "De tre tilbudene om sal"],
          ["Rente og ramme", `${pst(verdi("finans", "realrente"))} realrente og ${kr(rammeKr)} i ramme`],
        ]);
        l.classList.add("tk-navn");
        return kort(kortTittel("Lappene"), l);
      },
      notat: ["Ett sted å endre en forutsetning. Alt annet følger."] },
    ...(ALT === "b" ? [{ akt: 2, dyp: true, kort40: true, tittel: "Konserter: hva én konsert gir", tekst: "Forutsetningene møtes i Konserter, én rad per konsert. Billetter inn, pakke, publikumsutgift og leie ut. Det som er igjen, er bidraget.",
      kart: { fokus: ["salg", "pakke", "avtale_c", "konserter"], hoved: ["konserter"] },
      kort: () => kort(kortTittel("Konsert 6, Vesperhagen, i C"), regnestykke(),
        kortTittel("Bidrag fra alle tolv konsertene i C"), bidragSoyler("C"),
        liten("Summen er det sesongen gir før vi ser på når pengene kommer. Neste steg legger betalingene i riktig måned.")),
      notat: ["Konsert 6 fordi den er størst: 480 vil kjøpe, men C har 450 plasser.", "Samme formler for alle tolv og for A og B. B har sesongleie i stedet for leie per konsert.", "Konsert 1, 2, 7 og 11 går i minus: få billetter, men pakken koster det samme."] }] : []),
    ...(ALT === "c" ? [{ akt: 2, dyp: true, tittel: "Konserter: én rad per konsert", tekst: "Forutsetningene møtes i Konserter. Billetter er det minste av etterspørselen og plassene. Inn er oppgjøret, ut er pakken, publikumsutgiften og leien.",
      kart: { fokus: ["salg", "pakke", "avtale_a", "avtale_b", "avtale_c", "konserter"], hoved: ["konserter"] },
      kort: LAPP.konserter.kort,
      notat: ["Samme kort som på tavla.", "Rødt: salen er full."] }] : []),
    { akt: 2, dyp: true, kort40: true, tittel: "Modellen: fra tolv konserter til to tall", tekst: "Konserter regner hver konsert. Kontantstrøm legger betalingene i riktig måned. Til slutt blir det to tall per sal: nåverdi og behov.",
      kart: { fokus: ["konserter", "kontantstrom", "nv", "behov"], hoved: [] },
      kort: modellflyt,
      notat: ["Vis kjeden med C som eksempel: konsertene, så måned for måned, så de to tallene.", "Nåverdi sier hvor mye Maja tjener. Behov sier hvor mye hun ligger ute med på det verste.", "Samme formler for A og B."] },
    { akt: 2, dyp: true, kort40: true, tittel: "Kontantstrøm: måned for måned", tekst: "Betalingene fra alle tolv konsertene legges i riktig måned. Saldoen er summen så langt.",
      kart: { fokus: ["konserter", "avtale_b", "finans", "kontantstrom"], hoved: ["kontantstrom"] },
      kort: () => LAPP.kontantstrom.kort(true),
      notat: ["Billettpengene kommer måneden etter, pakken går ut før. Derfor går saldoen ned først.", "Månedsslutt skjuler forfall inne i måneden."] },
    { akt: 3, kort40: true, tittel: "Resultat: alt samles på ett ark", tekst: "Nåverdien og behovet for hver sal hentes inn i Resultater. Der står det Maja trenger for å velge.",
      kart: { fokus: ["nv", "behov", "resultater"], hoved: ["resultater"] },
      ut: "resultater",
      kort: () => kort(kortTittel("Inn i Resultater"), linjer([
        ["Nåverdi", "per sal, alle betalinger regnet om til kroner før sesongstart"],
        ["Behov", "det meste Maja ligger ute med underveis (laveste saldo for salen)"],
        [kr(rammeKr), "rammen Maja har"],
        ["4 handlinger", "A, B, C eller avstå"],
      ])),
      notat: ["Trykk videre: kartet går inn i Resultater og over i resultatsiden."] },
  ];

  let steg = 0;
  let utgang = null;
  function send() {
    if (ramme.contentWindow) ramme.contentWindow.postMessage({ tur: STEG[steg].kart }, "*");
  }
  ramme.addEventListener("load", send);
  // Når kartet endrer størrelse (dypt steg), må tavla tilpasse seg på nytt etter overgangen
  ramme.parentElement.addEventListener("transitionend", e => { if (e.propertyName === "width") send(); });

  function vis(i) {
    steg = Math.max(0, Math.min(STEG.length - 1, i));
    const st = STEG[steg];
    clearTimeout(utgang);
    utgang = null;
    lysbilde.classList.remove("ut");
    if (!ramme.src) ramme.src = ramme.dataset.src;
    lysbilde.classList.toggle("dyp", !!st.dyp);
    lysbilde.classList.toggle("bred", !!st.bred);
    lysbilde.classList.toggle("kort40", !!st.kort40);
    send();
    akter.forEach((li, j) => {
      li.classList.toggle("aktiv", j === st.akt || !!st.alle);
      li.classList.toggle("ferdig", j < st.akt);
    });
    tittelEl.textContent = st.tittel;
    tekstEl.textContent = st.tekst;
    kortEl.classList.remove("synlig");
    kortEl.innerHTML = "";
    kortEl.appendChild(st.kort());
    requestAnimationFrame(() => kortEl.classList.add("synlig"));
    notatEl.innerHTML = "";
    notatEl.appendChild(html("p", "", `Modellen, steg ${steg + 1} av ${STEG.length}. Hvem: ikke bestemt`));
    const ul = html("ul");
    st.notat.forEach(t => ul.appendChild(html("li", "", t)));
    notatEl.appendChild(ul);
    if (window.TUR && window.TUR.vedEndring) window.TUR.vedEndring(steg);
  }

  return {
    antall: STEG.length,
    get steg() { return steg; },
    vis,
    neste() {
      if (steg < STEG.length - 1) { vis(steg + 1); return true; }
      if (utgang) return true;
      if (!STEG[steg].ut || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      // Siste steg: kartet zoomer inn i lappen og går over i neste lysbilde
      lysbilde.classList.add("ut");
      ramme.contentWindow.postMessage({ turUt: STEG[steg].ut }, "*");
      utgang = setTimeout(() => { utgang = null; if (window.TUR.vedUtgang) window.TUR.vedUtgang(); }, 900);
      return true;
    },
    forrige() { if (steg > 0) { vis(steg - 1); return true; } return false; },
    vedEndring: null,
    vedUtgang: null,
  };
})();
