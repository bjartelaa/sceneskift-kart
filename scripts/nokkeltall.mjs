// Regner ut IRR, ROIC og ROE per sal og scenario med Konsertplan-motoren og skriver site/data/nokkeltall.js.
// Brukes på Resultatene og Blanding i presentasjonen (tilbakemelding nr 45). Utenfor caset: arbeidsboka har ikke disse målene.
// Kapitalen er startkapitalen på 250 000 kr (rammen) for alle, uten lån. Resultatet er summen av kontantstrømmen for sesongen.
//   IRR   renten per måned som gir nåverdi 0 for de månedlige kontantstrømmene (start før januar til juli)
//   ROIC  sesongens resultat før rente / 250 000
//   ROE   sesongens resultat etter rente på lån over rammen / 250 000
// Konsertplan må ligge ved siden av dette repoet. Kjør: node scripts/nokkeltall.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rot = join(dirname(fileURLToPath(import.meta.url)), "..");
const kp = join(rot, "..", "konsertplan", "src");
const { beregnAltI, beregnPlan, velgScenario } = await import(join(kp, "motor.js"));
const { besteBlanding } = await import(join(kp, "forslag.js"));
const { standardSesong } = await import(join(kp, "standard-2027.js"));

// IRR per måned: halvering mellom -99 % og 500 %. Flere fortegnsskift kan gi flere løsninger, så vi teller dem
function irr(cf) {
  const nv = r => cf.reduce((s, c, t) => s + c / (1 + r) ** t, 0);
  const roetter = [];
  let forrige = nv(-0.99);
  for (let i = -989; i <= 5000; i++) {
    const r = i / 1000, v = nv(r);
    if ((v > 0) !== (forrige > 0)) {
      let lo = r - 0.001, hi = r;
      for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; ((nv(m) > 0) === (nv(lo) > 0)) ? (lo = m) : (hi = m); }
      roetter.push((lo + hi) / 2);
    }
    forrige = v;
  }
  return { irr: roetter.length === 1 ? roetter[0] : null, antall: roetter.length };
}

const d = standardSesong();
const kapital = d.sesong.ramme;
const maal = r => {
  const i = irr(r.cf);
  return { irr: i.irr, irrAntall: i.antall, roic: r.netto / kapital, roe: (r.netto - (r.rentekostnad ?? 0)) / kapital,
           resultat: Math.round(r.netto), rente: Math.round(r.rentekostnad ?? 0), nv: Math.round(r.nv), behov: Math.round(r.behov) };
};

const scenarioer = d.sesong.scenarioer.map(sc => {
  const s = velgScenario({ ...d.sesong }, sc);
  const saler = {};
  for (const id of ["A", "B", "C"]) saler[id] = maal(beregnAltI(s, d.saler, d.program, d.saler.find(x => x.id === id)));
  return { navn: sc.navn, saler };
});

// Blandingen (Basis): samme valg som scripts/blanding.mjs
const b = besteBlanding(d.sesong, d.saler, d.program);
const program = d.program.map((k, i) => ({ ...k, salId: b.valg[i].salId, oppsett: b.valg[i].oppsett }));
const blandet = maal(beregnPlan(d.sesong, d.saler, program, k => d.saler.find(s => s.id === k.salId)));

const ut = { kapital, scenarioer, blanding: { caset: scenarioer[0].saler.C, blandet } };
writeFileSync(join(rot, "site", "data", "nokkeltall.js"),
  "// Generert av scripts/nokkeltall.mjs fra Konsertplan. Ikke rediger.\nwindow.NOKKELTALL = " + JSON.stringify(ut, null, 1) + ";\n");
const p = v => (v == null ? "ingen" : (v * 100).toFixed(1) + " %");
for (const sc of scenarioer) console.log(sc.navn.padEnd(18), ["A", "B", "C"].map(id => { const m = sc.saler[id];
  return `${id}: IRR ${p(m.irr)}${m.irrAntall > 1 ? "(" + m.irrAntall + ")" : ""} ROIC ${p(m.roic)} ROE ${p(m.roe)} NV ${m.nv}`; }).join(" | "));
console.log("Blandet", p(blandet.irr), p(blandet.roic), p(blandet.roe), blandet.nv, blandet.behov);
