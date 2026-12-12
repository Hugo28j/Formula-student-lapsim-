# LapLab · Formula Student

Nederlandstalige, statische lapsim-website met drie datadisciplines (Aero, Mech en Elo), een berekende circuitheatmap en een vergelijking van opgeslagen setups. Geen framework, account of API-sleutel nodig.

## Starten

Vereist Node.js 22 of nieuwer. Geen packages installeren.

```sh
npm run dev
```

Open http://127.0.0.1:4173. Gebruik een HTTP-server: ES-modules en JSON laden niet betrouwbaar via `file://`.

```sh
npm test
npm run check
```

De website staat volledig in `dist/`. Deze map kan op statische hosting of GitHub Pages worden gezet. De meegeleverde GitHub Actions-workflow kan handmatig worden uitgevoerd zodra Pages is ingesteld op GitHub Actions.

## Invoer en herkomst

Verplichte velden hebben een ster: autogewicht, rijdermassa, gewichtsverdeling voor, bandengrip μ, snelheidslimiet, wielvermogen en maximale wielkracht. Elk ontbrekend verplicht veld blokkeert de simulatie. Alle optionele velden mogen leeg blijven; hun terugvalwaarden staan in de app.

- 270 kg autogewicht: opgegeven door gebruiker. Aangenomen exclusief rijder; zet rijdermassa op 0 indien inclusief.
- 51% voor / 49% achter: onzekere schatting van gebruiker, label **Aanname**.
- Bij 60 km/u: downforce 207 N, drag 89 N, −Cl 2,448, Cd 1,054, iteratie 26138: uit aangeleverde aero-afbeelding. CFD is geen windtunnelmeting.
- 75 kg rijder, μ 1,65, 120 km/u, 60 kW wielvermogen, 3200 N maximale wielkracht: **Verzonnen** startwaarden.
- RWD is een zichtbare aanname. Modeldefaults: rolweerstand 0,015, rendement 90%, dichtheid 1,225 kg/m³, geen regeneratie en hulpverbruik. Lege aero-balans volgt de statische gewichtsverdeling.

`dist/data/aero-analysis.png` bevat de bronafbeelding. De aangeleverde `animatie.mp4` is bekeken als CFD-context: stroomlijnen met snelheid in m/s, geen extra numerieke voertuiginput. Video en screenshots met voorbeeldresultaten zijn niet als berekende rondetijdsdata gebruikt.

## Resultaten

- Berekende rondetijd, topsnelheid, netto accuverbruik per ronde.
- Circuitheatmap voor snelheid, acceleratie/remmen, accuvermogen en snelheidsverschil.
- Twee snelheidscurves tegen dezelfde baanafstand en cumulatieve tijddelta.
- Optionele accucapaciteit geeft geschat verbruik in procenten.
- CSV-export van afstand, snelheid, tijd, energie, versnellingen, vermogen, downforce, drag en coördinaten.

Setups en eigen circuits worden in **localStorage in dezelfde browser en op hetzelfde apparaat** bewaard. JSON-export/import maakt back-ups en uitwisseling mogelijk. Geen gedeelde teamdatabase of cloudsynchronisatie. Opslagquota/privacy-instellingen kunnen lokale opslag verhinderen; de app meldt dit.

## Model en beperkingen

Zelfgeschreven quasi-steady-state puntmassamodel op de circuitmiddenlijn, circa 1,5 m mesh. Bochtlimieten op basis van kromming, constante μ, statische aslast en aero-balans. Krachten bij 60 km/u schalen met v² en dichtheid. Een eenvoudige frictiecirkel combineert bocht- en aandrijf/remgrip. Voorwaartse/achterwaartse iteraties begrenzen de snelheid cyclisch over start/finish.

Wielkracht en wielvermogen vormen afzonderlijke limieten. Wielwerk, rendement, hulpverbruik en optionele begrensde regeneratie bepalen energie. Alle standaardcircuitberekeningen zijn vliegende ronden.

Geen geoptimaliseerde racelijn, lastoverdracht, lastgevoelig bandenmodel, slipdynamica, ophangingsmodel, hoogte/banking, batterijspannings/SOC-model of thermische vermogensafname. De rekenkern is getest tegen analytische gevallen, maar nog niet gevalideerd tegen een echte auto of gemeten rondes. FSG-reconstructies hebben bovendien geschatte schaal. Resultaten zijn indicatieve setuptrends.

## Circuitbronnen

1. **FSG 2019 en FSG 2023 Driverless**: [papalotis/layout-merchant](https://github.com/papalotis/layout-merchant/tree/9395a998462fdc7511d31af2b59c0a5bb108d80b), MIT. Onofficiële reconstructies uit wedstrijdvideo, schaal geschat. Afgeleide middenlijnen; conversie en ruwe kegels in `dist/data/tracks/event-sources.json` en `*-cones.json`. Geen officiële geometrie.
2. **FSDS Competition 1/2/3 en Default**: [EPFL-RT/track_database v3.0.0](https://github.com/EPFL-RT/track_database/tree/9f23eb3d6511406f4fdd8a1c5347f2f5b09ff59a/track_database/data), MIT. Virtuele banen; upstream CSV's lokaal gebundeld. Bronmanifest: `dist/data/tracks/fsds-sources.json`.

Licenties staan onder `dist/data/licenses/`. Eigen import: CSV `x,y` of `x_m,y_m`, meters, geordende gesloten middenlijn, 8–20.000 punten, maximaal 2 MB. Extra kolommen worden genegeerd; sprongen >80 m worden geweigerd.

## Thermische testdata

`dist/data/thermal.json` is een samenvatting van 10 logs uit de meegegeven **Cell Hotspot Test**-map. De app toont minimum/maximum en sensor-maxima per cel. Deze maxima hoeven niet gelijktijdig te zijn. Geen accucapaciteit, aandrijfvermogen of thermische rondesimulatie is uit de logs afgeleid. Alleen samenvattingen worden gebundeld; de originele ruwe logs blijven lokaal.

## Onderzochte lapsims

[OpenLAP](https://github.com/mc12027/OpenLAP-Lap-Time-Simulator) en [Baltic Racing](https://github.com/baltic-racing/Lap_Time_Simulation) zijn onderzocht als bestaande Formula Student-lapsims. Dit zijn MATLAB-projecten. Er is geen broncode daarvan overgenomen; de browserrekenkern is zelfstandig geschreven.
