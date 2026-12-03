# Sceneskift: tavla

Interaktivt kart over arbeidsboka i MET3 Arbeidskrav 2 (Bjarte Laa, Petter Garli, Maxime Boudailliez). Viser hvordan ark, forutsetninger og resultater henger sammen. Trykk på en lapp for å se hva den bygger på og hva den påvirker.

Presentasjonen på nett: https://bjartelaa.github.io/sceneskift-kart/site/ og tavla: https://bjartelaa.github.io/sceneskift-kart/site/tavla.html. Konsertplan: https://bjartelaa.github.io/konsertplan/.

## Åpne

- `site/index.html`: presentasjonen. Piltaster eller klikker for å bla, N viser notater for den som snakker. `#4` går rett til side 4, `#2.3` til steg 3 i turen, `#slutt` til avslutningen.
- Fullskjerm: knappen øverst til høyre eller F, som i Konsertplan. Gjelder både presentasjonen og tavla (modellkartet), også når kartet i turen har fokus. Esc avslutter. Skal dere inn i Konsertplan og tilbake, bruk heller nettleserens fullskjerm (Cmd+Ctrl+F i Chrome på Mac, med «Vis alltid verktøylinjen i fullskjerm» slått av, eller F11 på PC). Den holder over sidebytter. Fullskjermen fra knappen slutter når siden byttes, og nettleseren lar ikke en ny side starte fullskjerm av seg selv.
- Sidenummeret står nede til høyre og er det samme som i adressen: «3» er side 3, «2.4» er `#2.4` (turen og Blanding bygges opp trykk for trykk, og trykket teller fra 0). Forsiden har ikke nummer.
- Forklaringstekst (små setninger som «Hver prikk er en handling», ingressene og bildekilden) er skjult som standard. Knappen øverst til høyre på forsiden eller T slår den av og på. Valget huskes i nettleseren.
- Lerretet er 1600 × 900 og skaleres til skjermen. På andre skjermformater strekkes bakgrunnene ut over kanten, så det blir ingen striper.
- `site/tavla.html`: tavla alene. Direkte lenke til en lapp: `tavla.html#konserter`, `#nv`, `#salg` osv. Panelet viser «Hva vi har gjort» med tabellene fra arbeidsboka for hver lapp.

Presentasjonen åpner tavla og Konsertplan i samme fane med `?fra=presentasjon`. «Til presentasjonen» på tavla går tilbake til samme side og steg. Konsertplan åpnes fra Blanding med `&tilbake=slutt`, så «Tilbake til presentasjonen» går rett til avslutningen. Avslutningen («Takk for oss») har to knapper til spørsmålsrunden: «Åpne Konsertplan» (Anbefaling, også med `&tilbake=slutt`, og med `&blanding=1` så beste blanding er lagt inn i programmet og anbefalingen viser egen plan) og «Åpne modellkartet» (tavla). Begge leder tilbake til avslutningen. Konsertplan må ligge ved siden av dette repoet (`~/Documents/konsertplan`).

Siden trenger ikke nett: fonter, bilder og data ligger i mappa.

Tallene i presentasjonen (avtalekort, figurene, grensene og beslutningsreglene) hentes fra `site/data/graph.js`, altså fra arbeidsboka. Teksten står i `site/index.html`. Rådet etter caset (`#5`) var merket «Utkast» til 1.12.2026, da gruppa godkjente formuleringen.

Usikkerheten (`#4`) blas med piltastene gjennom de fire scenarioene: Basis (`#4.0`), Lav etterspørsel (`#4.1`), Høyere pakkepris (`#4.2`) og Samlet (`#4.3`). Knappene virker også med musa, og piltasten fortsetter derfra. Anbefalingen nederst på Usikkerheten følger valget: høyest nåverdi blant avtalene som holder rammen og gir pluss, ellers avstå. På Resultatene viser prikkene tallene når man holder over eller trykker.

## Blanding (`#6`)

Tvisten etter caserådet: tolv billetter, alle i C. Neste trykk snur dem til salen som gir høyest nåverdi innenfor rammen, og tallene teller fra alt i C til blandingen. Merket «Utenfor caset». Tallene kommer fra Konsertplan-motoren:

```
node scripts/blanding.mjs
node scripts/nokkeltall.mjs
```

Skriptet bruker `besteBlanding` i `../konsertplan/src/forslag.js` og skriver `site/data/blanding.js`. Kjør det på nytt hvis Konsertplan eller casen endres.

`nokkeltall.mjs` skriver `site/data/nokkeltall.js`: IRR per måned, ROIC og ROE for alt i C og blandingen (og per sal og scenario, som ikke vises). Raden under nåverdien på Blanding viser IRR og ROE (tilbakemelding nr 45, utenfor caset; ROIC ble tatt bort 3.12.2026). Kapitalen er startkapitalen på 250 000 kr. ROIC er sesongens resultat før rente, ROE etter rente på lån over rammen. Kjør det på nytt hvis Konsertplan eller casen endres.

## Turen og panelet

Side 2 er en tur gjennom tavla i ti steg (`site/tur.js`): hele kartet, veien fra data til råd, data, forutsetninger, modell og til slutt Resultater, som glir over i resultatsiden. Veien fra data til råd (`#2.1`) viser samme kart som oversikten, med en linje gjennom Rå_ordrer, Ordrer_renset, Konserter, Kontantstrøm, Resultater og Rådet til Maja. De andre lappene er dempet. Tavla ligger i en ramme (`tavla.html?tur`) og får beskjed om hvilke lapper som skal i fokus.

Tabellene og tallene per lapp ligger i `site/detaljer.js` og `site/detaljer.css`. Både turen og panelet på tavla bruker dem, så tallene er like begge steder. Stegene som ble kuttet fra turen 29.10 finnes i panelet på tavla, og i git (commit bcc16d0).

## Oppdatere etter endringer i arbeidsboka

Trådene tegnes ikke for hånd. De regnes ut fra formlene i arbeidsboka:

```
python3 scripts/extract_graph.py "<sti til Sceneskift_AK2_modell.xlsx>"
```

Skriptet åpner arbeidsboka bare for lesing og skriver `site/data/graph.js`. Noen få ordrerader kommer med som eksempler: de seks første, de avbrutte og de dobbeltførte. Dataene er fiktive og laget for MET3.

- `scripts/kart_config.py`: hvilke navngitte celler hver lapp samler, hvor lappen henger og teksten om den. Fire tråder er lagt inn for hånd (Power Query og notatet) og vises stiplet.
- Dempede tråder (til Kontroller, fra hjelpecellene og fra forutsetningene til Usikkerhet og Resultater) synes når en av lappene velges.

## Versjonsmerke

Lenkene til CSS og JS i `site/index.html` og `site/tavla.html` har `?v=<dato><bokstav>`. Bytt det ved hver endring i CSS eller JS, så nettleseren ikke blander ny side med gammelt stilark fra hurtiglageret.

## Bilder

Konsertbilder til presentasjonen, komprimert, ligger i `site/img/`. De brukes ikke på tavla. Originalene ligger i `bilder-original/` og er holdt utenfor git.

`sal-a.jpg`, `sal-b.jpg` og `sal-c.jpg` er hentet fra utleiernes case-nettsider (alu042.github.io/met3-lune-sal, met3-soyleverket, met3-skarvkaien). Nettsidene er fiktive og laget for MET3, og bildene ser KI-genererte ut.
