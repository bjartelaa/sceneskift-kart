// Turen gjennom modellkartet: hele kartet først, så hver del (data, forutsetninger, modell, resultat).
// Hver del starter med en oversikt over lappene sine, og zoomer så inn på én lapp om gangen.
// Tavla ligger i en ramme (tavla.html?tur) og får beskjed om hvilke lapper som skal i fokus.
// På de dype stegene blir kortet til venstre bredt og kartet smalt, så tabellene får plass.
// Forutsetninger, Modellen, Kontantstrøm og Resultat (kort40) har forklaringen på 40 % av bredden og kartet på resten (tilbakemelding nr 27, 32 og 33).
window.TUR = (() => {
  const { G, D, node, verdi, nb, kr, pst, rammeKr, html, kortTittel, liten, linjer, kort, tabell, LAPP } = window.DETALJER;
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

  // Rå_ordrer (2.3): et grovt utdrag av ordrefila slik den kom fra Flytbillett. Ett eksempel på hver rad
  // som må renses eller trekkes fra, farget etter hva den er. Hvordan vi gjør det, står på 2.4.
  // Erstattet listen over de 21 radene som tas ut (tilbakemelding nr 54, 7.12.2026)
  function raaUtdrag() {
    const merk = r => ({
      avbrutt: "avbrutt", dup: "ført to ganger", fri: "fribillett",
      refusjon: `refusjon av ${r[6].replace("FB-26-", "")}`, refundert: "refundert senere",
    })[r[1]] || "";
    const rader = [["Rad", "Transaksjon", "Dato", "Konsert", "Type", "Status", "Antall", "Beløp", "Merk"]];
    let forrige = 1;   // rad 1 i arket er overskriftene
    for (const r of D.raa.utdrag) {
      if (r[0] > forrige + 1) rader.push({ cls: "u-hull", celler: ["⋮", `${nb(r[0] - forrige - 1)} rader`, "", "", "", "", "", "", ""] });
      rader.push({ cls: r[1] ? "u-" + r[1] : "", celler: [String(r[0]), r[2], r[3].slice(0, 10).split("-").reverse().join("."), r[4], r[5], r[7], String(r[9]), nb(r[10]), merk(r)] });
      forrige = r[0];
    }
    const V = D.billettvei;
    return kort(kortTittel("Utdrag av ordrefila, slik den kom"), tabell(rader, "tett raa-utdrag"),
      linjer([[nb(D.raa.rader), `rader i fila: ${nb(D.raa.ordrer)} ordrer og ${D.raa.refusjoner} refusjoner. I fila ligger ${V.avbrutt[0]} avbrutte, ${V.duplikater[0]} ført to ganger og ${V.fri[0]} fribilletter.`]]),
      liten("Neste side viser hvordan vi renser og finner de betalte billettene."));
  }

  // Konserter (2.7): én konsert regnet ut og bidraget fra alle tolv, med C som eksempel.
  // Erstattet kjeden «fra tolv konserter til to tall» 7.12.2026 (gruppa valgte alternativ B)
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
  // Bidraget fra hver av de tolv konsertene som søyler, konsert 6 uthevet, summen til høyre.
  // Hold over (eller trykk på) en søyle for å se tallene for konserten (7.12.2026)
  function bidragSoyler(a) {
    const { lag, artister, fortegn } = window.DETALJER;
    const v = K.map(k => bidrag(k, a)), sum = v.reduce((s, x) => s + x, 0);
    const W = 640, H = 120, topp = 18, venstre = 0, sumB = 130;
    const hoy = Math.max(0, ...v), lav = Math.min(0, ...v);
    const svg = lag("svg", { class: "bidrag-soyler", viewBox: `0 0 ${W} ${H + 22}` });
    const b = (W - sumB - venstre) / v.length;
    const sy = x => topp + (hoy - x) / (hoy - lav) * (H - topp);
    const y0 = sy(0);
    const soyler = v.map((x, i) => {
      const k6Merket = K[i] === k6;
      const g = lag("g", { class: "soyle-g", tabindex: 0, role: "button", "aria-label": `Konsert ${i + 1}, ${artister[i]}: ${kr(x)}` });
      g.append(
        lag("rect", { class: "treff", x: venstre + i * b, width: b, y: 0, height: H + 22 }),
        lag("rect", { class: (x < 0 ? "neg" : "pos") + (k6Merket ? " merket" : ""), x: venstre + i * b + 4, width: b - 8, y: Math.min(sy(x), y0), height: Math.max(1, Math.abs(sy(x) - y0)) }),
        lag("text", { x: venstre + i * b + b / 2, y: H + 18, "text-anchor": "middle", class: k6Merket ? "merket" : "" }, String(i + 1)));
      svg.appendChild(g);
      return g;
    });
    svg.appendChild(lag("line", { class: "null", x1: 0, x2: W - sumB + 4, y1: y0, y2: y0 }));
    svg.appendChild(lag("text", { class: "sum-etikett", x: W, y: topp + 4, "text-anchor": "end" }, "Sum tolv"));
    svg.appendChild(lag("text", { class: "sum-tall", x: W, y: topp + 34, "text-anchor": "end" }, kr(sum)));

    // Tallene for én konsert i en lapp over søylen
    const TB = 300, TH = 176;
    const tips = lag("g", { class: "bidrag-tips" });
    const boks = lag("rect", { width: TB, height: TH });
    const linjeY = [30, 62, 88, 114, 140, 166];
    const t = linjeY.map((y, j) => lag("text", { x: 16, y, class: j === 0 ? "navn" : j === 5 ? "sum" : "" }));
    const tv = linjeY.slice(1).map(y => lag("text", { x: TB - 16, y, "text-anchor": "end" }));
    tips.append(boks, ...t, ...tv);
    svg.appendChild(tips);
    let festet = null;
    function vis(i) {
      soyler.forEach((g, j) => g.classList.toggle("aktiv", j === i));
      if (i == null) { tips.classList.remove("synlig"); return; }
      const k = K[i], leie = a === "A" ? k.leie_A : a === "C" ? k.leie_C : 0;
      const rader = [
        [`${k["billetter_" + a]} billetter`, ""],
        ["Billettoppgjør", fortegn(k["oppgjor_" + a])],
        ["Pakke", fortegn(-(k.pakke1 + k.pakke2))],
        ["Publikum og leie", fortegn(-(k["publikum_" + a] + leie))],
        ["Bidrag", kr(v[i])],
      ];
      t[0].textContent = `${i + 1}. ${artister[i]}`;
      rader.forEach(([etikett, verdi], j) => { t[j + 1].textContent = etikett; tv[j].textContent = verdi; });
      tv[4].classList.toggle("minus", v[i] < 0);
      // Over søylene, sentrert på søylen, innenfor bredden
      const x = Math.max(0, Math.min(W - TB, venstre + i * b + b / 2 - TB / 2));
      tips.setAttribute("transform", `translate(${x}, ${-TH - 8})`);
      tips.classList.add("synlig");
    }
    soyler.forEach((g, i) => {
      g.addEventListener("mouseenter", () => vis(i));
      g.addEventListener("mouseleave", () => vis(festet));
      g.addEventListener("focus", () => vis(i));
      g.addEventListener("blur", () => vis(festet));
      g.addEventListener("click", e => { e.stopPropagation(); festet = festet === i ? null : i; vis(festet ?? i); });
    });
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
    { akt: 0, dyp: true, tittel: "Rå_ordrer: fila slik den kom", tekst: "Ordrefila fra Flytbillett ligger urørt i arbeidsboka. Avbrutte betalinger, doble rader, refusjoner og fribilletter står sammen med de vanlige ordrene, så den må renses før vi kan telle.",
      kart: { fokus: ["raa_ordrer"], hoved: ["raa_ordrer"] },
      kort: raaUtdrag,
      notat: ["Ordrefila er urørt: én rad er én transaksjon, ikke én billett.", "Fargene viser radene som skal ut eller trekkes fra. Neste side viser hvordan.", "Radnummeret er raden i arket Rå_ordrer. Rad 1 er overskriftene.", "Duplikatene er identiske rader med samme transaksjonsnummer, alle på konsert 8."] },
    { akt: 0, dyp: true, tittel: "Fra billetter i ordrene til betalte billetter", tekst: "Etter rensingen trekker vi fra refusjoner og fribilletter. Det som står igjen, er billettene som ga inntekt.",
      kart: { fokus: ["ordrer_renset"], hoved: ["ordrer_renset"] },
      kort: () => LAPP.raa_ordrer.kort(true),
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
    { akt: 2, dyp: true, kort40: true, tittel: "Konserter: hva én konsert gir", tekst: "Forutsetningene møtes i Konserter, én rad per konsert. Billetter inn, pakke, publikumsutgift og leie ut. Det som er igjen, er bidraget.",
      kart: { fokus: ["salg", "pakke", "avtale_c", "konserter"], hoved: ["konserter"] },
      kort: () => kort(kortTittel("Konsert 6, Vesperhagen, i C"), regnestykke(),
        kortTittel("Bidrag fra alle tolv konsertene i C"), bidragSoyler("C"),
        liten("Summen er det sesongen gir. Neste steg: når pengene kommer.")),
      notat: ["Konsert 6 fordi den er størst: 480 vil kjøpe, men C har 450 plasser.", "Samme formler for alle tolv og for A og B. B har sesongleie i stedet for leie per konsert.", "Konsert 1, 2, 7 og 11 går i minus: få billetter, men pakken koster det samme."] },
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
