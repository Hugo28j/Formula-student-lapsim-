# LapLab · Formula Student

De beschikbare auto’s zijn **24 car**, **FS2025/2026 · pre**, **FS2026/2027 · updated auto** en het bestaande **FS2026/2027 · Planned**-ontwerpscenario. De pre behoudt de voertuigbasis en aero uit map2025-2026. Op verzoek van de gebruiker worden alleen ontbrekende waarden aangevuld uit de actuele beschikbare configuratie. Elke aanvulling is herkenbaar als Overgenomen of Aanname. De gemeenschappelijke rijdermassa is75 kg; de eerdere v3-migratie stelde dit ook in op de bestaande opgeslagen setups. Formulierdatums blijven broninformatie en veranderen de bevestigde seizoenindeling niet.

**24 car** gebruikt uitsluitend het historische voertuigmodel `Lap time simulations/Openlap/a__Cars/Car.xlsx`, plus de gemeenschappelijke rijder75 kg en expliciete modelkeuzes. Het modeltotaal367 kg wordt292 kg auto +75 kg rijder; dit is geen gemeten chassisgewicht. Eigen aeroCl1,77/Cd0,85, oppervlak1,13 m²,60% balans en statisch gewicht voor, wielbasis1,55 m, wielstraal0,265 m,30 Nm-curve tot4300 rpm en reductie3,5. Geen huidige CFD, CAN-stroominstellingen of elektrische packeigenschappen bijgemengd. Naam24 car bewijst geen werkelijk racejaar. Celverwijzingen, bronhash en ongemapte context staan in `dist/data/car-24.json`; opbouwen met `node scripts/build-car-24.mjs`.

De **Inverter-map** met BAMOCAR700-100 hoort op expliciete aanwijzing van de gebruiker bij **2025/2026**. Het oude TVSD-formulier noemt DTI HV-550: deze bronafwijking blijft vermeld. De93 V is benchvoeding en14,85–43,85 A rms is fasestroom. Zonder controllerconversies en vermogensmetingen geen wielvermogen, DC-limiet, rendement of thermische curve afgeleid. Bestaande aanvullingen blijven herkenbare scenario-invoer. De v8-migratie voegt24 car toe en corrigeert hardwaremetadata van de oude ingebouwde preset/actieve oude setup, met behoud van overige invoer en eigen snapshots.


De pre bevat de race-documentwaarden243 kg zonder rijder,43,21% voor,reductie4,8,2,13 kWh,54 Nm continu,6000 rpm en oude aero 386,4375/173,25 N bij 41,5 km/u (gebruikerscorrectie 12 december 2026, balans42,7%; eerdere 80/60-km/u-interpretatie vervalt). Deze waarden worden niet door aanvullingen overschreven. Aanvullingen zijn onder meer μy1,44/μx1,28,95,76 km/u plafond,32,175 kW wielplafond,1211,811 N wielkracht,90% DC-naar-wiel/95% transmissierendement,0,2032 m nominale wielstraal,Crr0,001,275 V constante klemreferentie (opgegeven maximum oude auto),300 A AC-limiet en 130 A actuele DC-testinstelling en17,05°C historische startreferentie. Dit zijn bestaande model-/testreferenties, geen bewezen oude racewaarden. De nieuwe CFD-coëfficiënten worden niet op de oude aerokaart toegepast. Onbekende geometrie,weerstand,thermiek en curves blijven leeg.

De pre is direct simuleerbaar met de expliciete aanvullingen. Bij handmatig leegmaken van verplichte invoer blijft de bestaande validatie gelden. Het bronmanifest `dist/data/car-2025-2026-pre.json` houdt mapwaarden in `inputs`, aanvullingen in `supplementInputs` en de oorspronkelijke bronhiaten in `missingFromFolder`. Het wordt opgebouwd met `node scripts/build-folder-pre.mjs`; de veldspecifieke bronlijst en de regel om alleen ontbrekende passende invoer aan te vullen staan in `dist/folder-pre.js`.

De updated auto krijgt CFD sharp van 9 december 2026: 335,7/131,8 N bij afgeleide 41,5 km/u, ClA 4,1154 m²/CdA 1,6163 m², balans 52,96% voor (referentieoppervlak nog onbekend) en gekozen nieuwe CAN-instelling130 A (standaard) of40 A. Overige bruikbare oude waarden, inclusief mechanica,motor/accu en historische startreferenties, krijgen **Overgenomen** en behouden hun bronperiode2025/2026. Het exacte nieuwe hardwaretype,rendement,koppel-/thermische curves en de nieuwe weging zijn onbekend. Geen naam of verbetering van een nieuw component is verzonnen. Afgeleid wielvermogen gebruikt het gekozen DC-stroomprofiel en de ongewijzigde spanningsreferentie 293,02 V bij historische data; dat is geen gemeten wielvermogen. Beide seizoensauto’s hebben 300 A AC als documentatie, zonder zelfstandig koppelmodel.

Alle drie staan in Opgeslagen setups en kunnen direct worden gesimuleerd en vergeleken. Bij Voertuigdata staat een volledige vergelijking van alle invoervelden. Bron-, aanname-, overname- en configuratiemetadata blijven na JSON-export/import behouden. De eenmalige v3-migratie vult de automatisch gemaakte pre aan en past alleen de gemeenschappelijke rijdermassa aan in eigen snapshots; overige eigen invoer blijft bewaard. Oude diagnostische modellen blijven beschikbaar in een ingeklapte sectie. De circa100-s-ronde is niet als kalibratie gebruikt.

Onderstaande eerdere ontwikkelnotities beschrijven ook de diagnostische scenario's; voor de huidige standaardauto's geldt de indeling hierboven en in `dist/season-cars.js`.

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

- 243 kg zonder rijder: voertuigformulier `Vehicle Performance!B16`, FR54/FL51/RR68/RL70 kg. Vervangt de aanvankelijk opgegeven 270 kg.
- 43,21% voor / 56,79% achter: uit deze hoekgewichten afgeleid. Vervangt de aanvankelijke schatting 51/49. Rijklaar wegen is nog nodig.
- Bij 60 km/u: downforce 207 N, drag 89 N, −Cl 2,448, Cd 1,054, iteratie 26138: uit aangeleverde aero-afbeelding. CFD is geen windtunnelmeting.
- De startsetup combineert documentvoertuig, huidige CFD en de werkelijk gelogde testinstelling130 A DC; een40-A-endurancetestscenario staat als referentie klaar. Dit zijn samengestelde scenario's, geen gemeten volledige configuraties. De huidige endurance-instelling is nog te bevestigen.
- Alleen-bronwaarden laat ontbrekende verplichte data leeg. De direct simuleerbare scenario's gebruiken zichtbare aannames:75 kg rijder; μy1,44/μx1,28 en Crr0,001 uit het oude model; nominale straal0,2032 m;95% transmissie- en90% DC-naar-wiel rendement;266,4 V constante nominale klemreferentie;42,7% aero-balans uit een andere kaart. Geen willekeurige nieuwe voertuiggetallen.
- RWD, reductie4,8,2,13 kWh opgegeven bruikbaar,0 kW regen,60 kW DC-piek,54 Nm continu en6000 rpm komen uit bronstukken.60 kW is geen wielvermogen. Afgeleide wielplafonds:9,5904 kW bij40 A en31,1688 kW bij130 A, beide bij de aangenomen constante nominale spanning/rendement. Wielkracht≈1212 N en geometrisch snelheidsplafond≈95,76 km/u hangen af van nominale bandstraal en transmissierendement.
- Lege optionele data blijft leeg; expliciete modelterugval wordt getoond. Geen lastoverdracht zonder geometrie, geen thermiek zonder weerstand/warmtecapaciteit, geen OCV/SOC-spanningscurve uit nominale spanning. Opgegeven2,13 kWh is vrijwel gelijk aan nominale energie; werkelijk bruikbaar bereik is nog niet gemeten.

`dist/data/aero-analysis.png` bevat de bronafbeelding. De aangeleverde `animatie.mp4` is bekeken als CFD-context: stroomlijnen met snelheid in m/s, geen extra numerieke voertuiginput. Video en screenshots met voorbeeldresultaten zijn niet als berekende rondetijdsdata gebruikt.

## Resultaten

- Berekende rondetijd, topsnelheid, netto accuverbruik per ronde.
- Circuitheatmap voor snelheid, acceleratie/remmen, accuvermogen en snelheidsverschil.
- Twee snelheidscurves tegen dezelfde baanafstand en cumulatieve tijddelta.
- Optionele accucapaciteit geeft geschat verbruik in procenten.
- CSV-export van afstand, snelheid, tijd, energie, versnellingen, vermogen, downforce, drag en coördinaten.

Setups en eigen circuits worden in **localStorage in dezelfde browser en op hetzelfde apparaat** bewaard. JSON-export/import maakt back-ups en uitwisseling mogelijk. Geen gedeelde teamdatabase of cloudsynchronisatie. Opslagquota/privacy-instellingen kunnen lokale opslag verhinderen; de app meldt dit.

## Model en beperkingen

Zelfgeschreven quasi-steady-state puntmassamodel op de circuitmiddenlijn, circa 1,5 m mesh. Bochtlimieten op basis van kromming, constante μ, statische aslast en aero-balans. Krachten bij de per setup instelbare referentiesnelheid schalen met v² en dichtheid (oude exports: 60 km/u). ClA/CdA, indien ingevuld, sturen de krachten direct via ½ρv²; een actieve snelheidskaart heeft voorrang. De bronkrachten blijven zichtbaar. Met CFD-oppervlakte A worden −Cl en Cd automatisch berekend. De oude 207/89-N CFD blijft in de diagnostische archiefbron. Een eenvoudige frictiecirkel combineert bocht- en aandrijf/remgrip. Voorwaartse/achterwaartse iteraties begrenzen de snelheid cyclisch over start/finish.

Wielkracht en wielvermogen vormen afzonderlijke limieten. Wielwerk, rendement, hulpverbruik en optionele begrensde regeneratie bepalen energie. Alle standaardcircuitberekeningen zijn vliegende ronden.

Het basismodel bevat geen lastoverdracht of dynamisch packmodel. Geavanceerd kan onderstaande effecten activeren. Beide niveaus blijven QSS: geen geoptimaliseerde racelijn, transiënte slipdynamica, ophangingskinematica of hoogte/banking. De rekenkern is getest tegen analytische gevallen, maar nog niet gevalideerd tegen een echte auto of gemeten rondes. FSG-reconstructies hebben bovendien geschatte schaal. Resultaten zijn indicatieve setuptrends.

## Circuitbronnen

1. **FSG 2019 en FSG 2023 Driverless**: [papalotis/layout-merchant](https://github.com/papalotis/layout-merchant/tree/9395a998462fdc7511d31af2b59c0a5bb108d80b), MIT. Onofficiële reconstructies uit wedstrijdvideo, schaal geschat. Afgeleide middenlijnen; conversie en ruwe kegels in `dist/data/tracks/event-sources.json` en `*-cones.json`. Geen officiële geometrie.
2. **FSDS Default**: [EPFL-RT/track_database v3.0.0](https://github.com/EPFL-RT/track_database/tree/9f23eb3d6511406f4fdd8a1c5347f2f5b09ff59a/track_database/data/fsds_default), MIT. Virtuele baan; upstream CSV lokaal gebundeld. Bronmanifest: `dist/data/tracks/fsds-sources.json`. De drie Competition-banen zijn op verzoek verwijderd.

Licenties staan onder `dist/data/licenses/`. Eigen import: CSV `x,y` of `x_m,y_m`, meters, geordende gesloten middenlijn, 8–20.000 punten, maximaal 2 MB. Extra kolommen worden genegeerd; sprongen >80 m worden geweigerd.

## Nieuwe brondata en ontbrekende invoer

`dist/data/team-data.json` bevat alle nieuwe invoer, broncellen, jaartallen, aannames, documentcontext, bronconflicten en ontbrekende data. De website toont dit bij Voertuigdata met vier laadknoppen. `scripts/build-team-data.mjs` bouwt dit manifest uit beoordeelde bronwaarden; de originele teamdocumenten worden niet gepubliceerd.

`dist/data/current-testing.json` bevat geselecteerde statistieken uit2.547.629 unieke CAN-frames, DBC-definities, bronhashes en tijdsdekking. De instellingen40/130 A komen uit0x4C4-limitstatus;300 A AC is fasestroom. Temperatuur is×0,1°C, snelheid isERPM. Geen omzetting naar mechanisch rpm zonder bevestigde poolparen; de samengestelde teamfactorERPM/1785,794 m/s staat als referentie bewaard. Verdachte Vdc666 V wordt niet als nominale spanning overgenomen. Inverter-DC-energie1,842 kWh uit de endurancetest dekt slechts1029,471 van1416,554 s en is geen volledige ritenergie of capaciteitsmeting. Het optionele script `scripts/prepare-testing-summary.mjs <beoordeeld-auditpad>` bouwt deze samenvatting; ruwe logs en tokens blijven buiten de repository.

Overige documentdata staat als context bij Aero/Mech/Elo:7,5 kg ongeveerd per hoek,3,8/4,1 Hz rijfrequentiedoelen,5636 Nm/deg chassis,192 mm remschijven,1,0 bar banddruk,20 kg aeropakketmassa,72s1p8 Ah,266,4/302,4 V,240 A celcontinu/280 A3s,8 A laden,3,25/4,2 V celgrenzen,60/45°C ontlaad/laadafschakeling,5,5 L/min inverterkoeling en134 W LV-piek op eigen LV-accu. Deze krijgen alleen een rekenwerking wanneer het bestaande model en de gegevens dat ondersteunen; massa wordt niet dubbel geteld.

Normaal nog nodig:rijklare weging/rijdermassa, gemeten grip, rolstraal en limiter, actuele stroom-/vermogensinstellingen, werkelijk wielvermogen/rendement en het exacte circuit van de circa100-s-ronde. Complexer nog nodig:wielbasis, sporen, CG, rolstijfheidsaandeel, bandenlast-/slipdata, rembalans/inertie, motor-/wielcurves, OCV/SOC en weerstand, bruikbare energie, thermiek/derating en huidige aero-balans/rijhoogtekaart. Documenten noemen2026 en het vorige model noemt2025; de gebruiker beschrijft de wedstrijdmap als vorigjaar. Dat verschil is zichtbaar gehouden. Geen100-s-kalibratie.

Nieuwe tests verifiëren dat bronzuivere invoer geen onbekende kritieke waarden invult, testscenario's alleen in stroom/afgeleid vermogen verschillen, DC-limieten vóór rendement werken en herkomst na export/import behouden blijft. De voorwaartse solver controleert nu het vermogen op de segmentmiddens, zodat ook Basis bij acceleratie het DC-plafond respecteert.

## Thermische testdata

`dist/data/thermal.json` is een samenvatting van 10 logs uit de meegegeven **Cell Hotspot Test**-map. De app toont minimum/maximum en sensor-maxima per cel. Deze maxima hoeven niet gelijktijdig te zijn. Geen accucapaciteit, aandrijfvermogen of thermische rondesimulatie is uit de logs afgeleid. Alleen samenvattingen worden gebundeld; de originele ruwe logs blijven lokaal.

## Onderzochte lapsims

[OpenLAP](https://github.com/mc12027/OpenLAP-Lap-Time-Simulator) en [Baltic Racing](https://github.com/baltic-racing/Lap_Time_Simulation) zijn onderzocht als bestaande Formula Student-lapsims. Dit zijn MATLAB-projecten. Er is geen broncode daarvan overgenomen; de browserrekenkern is zelfstandig geschreven.


## Uitbreiding: endurance, FS-tests en geavanceerde invoer

- FSAE Lincoln 2019 Endurance (Perrin): 1406,7 m, met rijder. Caltech OpenLap, GPL-3.0.
- FS Germany2026: de door gebruiker aangeleverde kaart vervangt de oude GitHub-geometrie van1423,6 m. Jaar2026 door gebruiker bevestigd. Rondelengte1.100 m op gebruikersopgave. De hele middenlijn is uniform geschaald; lokale bochtstralen zijn niet ingemeten. Lengterevisie2 vervangt eenmalig de oude opgeslagen schaallengte; eigen latere aanpassingen blijven bewaard.
- FS Spain Endurance: de witte route uit de tweede teamafbeelding, standaard circa1053 m volgens gebruiker. Montmeló, Circuit de Barcelona-Catalunya; opgegeven breedte3–4 m alleen als context. Geen bevestigde jaargang.
- Beide kaarten hebben een afgeleide middenlijn, geen ingemeten kegel- of race-lijn. Bronafbeeldingen, pixelankers, hashes en schaalbasis staan in `dist/data/tracks/maps/` en de `*-trace.json`-manifesten. `node scripts/build-image-tracks.mjs` bouwt CSV en catalogus uit de gebundelde bronnen.
- Rondelengte en rijrichting zijn in de simulator aanpasbaar en worden lokaal per circuit bewaard. Beide auto’s rekenen steeds met dezelfde actuele baan. Rijrichting/start-finish zijn onbevestigd: de marker heet Referentie. Hoogte, helling, banking en niet zichtbare slaloms zijn niet verzonnen of berekend.
- Lincoln blijft een afzonderlijke historische onofficiële bronbaan. Catalogus, licenties en beperkingen: `dist/data/tracks/endurance-sources.json`.
- FSG19/FSG23 en alle FSDS-banen zijn expliciet driverless. Eigen imports hebben een keuze voor met rijder, driverless of onbekend.
- Acceleratie: stilstand 0,30 m vóór de tijdlijn; 75 m getimede afstand. Geen reactietijd of stopzone.
- Skidpad: 2 rechter- en 2 linkercirkels, gemiddelde van cirkel 2 en 4. Straal 9,125 m is een gekozen middenlijn binnen de 3 m-baan. Geen aan-/uitloop, kegelfouten of geoptimaliseerde lijn.
- Geometrische afmetingen/procedure: [FS Rules 2026 v1.1 D4/D5](https://www.formulastudent.de/fileadmin/user_upload/all/2026/rules/FS-Rules_2026_v1.1.pdf). Deze twee tests zijn regelgeometrie, geen gemeten evenementen.

### Basis en Geavanceerd

De modus wordt per setup opgeslagen. Oudere setups worden als Basis geladen. Bij vergelijken wordt voor beide setups de gekozen actieve modus gebruikt. De geavanceerde middenpuntsintegratie en asgewijze frictie-ellips kunnen ook zonder extra invoer een iets ander resultaat geven dan Basis. Beide zijn modelschattingen, niet gevalideerd tegen rondedata.

Alle 29 nieuwe numerieke velden en drie CSV-curves zijn optioneel. Functies worden alleen actief wanneer de nodige invoer beschikbaar is:

- Aero: constante relatieve tegen-/meewind en een snelheid/downforce/drag-kaart. Buiten het kaartbereik v²-extrapolatie; geen windrichtingsveld of yaw/rijhoogtekaart.
- Mech: wielbasis, CG-hoogte, voor-/achterspoor en rolstijfheidsaandeel; quasi-statische langs-/dwarslastoverdracht, bandlastgevoeligheid, referentielast, aparte μx, rembalans, equivalente roterende massa en wielstraal. Geen veer-/demper- of transiënt bandenmodel.
- Elo: reductie, motorkoppel, max. rpm, transmissierendement, wielvermogen/snelheid- en motorkoppel/rpm-curves. Alle koppels zijn de som over de motoren vóór reductie.
- Pack: openklemspanning, lege spanning, echte elektrische weerstand, laad-/ontlaadstroom, bruikbare kWh, start-SOC. Stroom-/spanningslimieten sturen beschikbaar wielvermogen; I²R-verlies telt mee in netto energie. Lege spanning kan lineaire OCV/SOC-afname activeren.
- Thermiek: begin-/omgevingstemperatuur, thermische capaciteit, lineaire koeling en twee expliciete deratingdrempels. Eén gemiddelde packtemperatuur uit I²R-opwarming, geen voorspelling van de heetste cel of tab. Ontbrekende temperatuurgrenzen worden nooit uit sensor-maxima afgeleid.
- Een complete enduranceprognose herhaalt het circuit met overdracht van SOC en temperatuur. Leeg aantal ronden = dichtstbijzijnde gehele aantal bij 22 km. Zonder pit-/rijderswisseltijd, verkeer of opwarmronde.

Geen gegevens nodig voor een onderdeel? Laat ze leeg. De resultaten tonen actieve effecten, ontbrekende input en toegepaste aannames. CSV bevat ook SOC, packtemperatuur, spanning, stroom en packverlies; niet-berekende waarden blijven leeg.

### Elo-audit van de meegegeven map

`dist/data/elo-audit.json` bevat 516.496 NTC-metingen uit 10 logs. De echte sensorposities zijn overgenomen uit `ntc_web/app.js`; geen temperatuurveld geïnterpoleerd. 28 sensoren meten oppervlak (boven-/middenvlak); A0_1, A1_1, A3_1 en A4_1 meten aparte aansluitlippen. Oppervlakmaximum 57,17 °C; tabmaximum 60,17 °C. Maxima kunnen op verschillende tijdstippen vallen. De elektrische 4×4-pinmatrix wordt niet meer als fysieke celkaart getoond.

De Cell Hotspot Test-map bevat geen onderbouwde capaciteit, packconfiguratie, tractiespanning, stroom, elektrische packweerstand, motorcurves of koelingscondities. `resistance_ohm` is NTC-weerstand. Arduino 5 V en de UI-kleurschaal 20–60 °C zijn geen accuspanning of BMS-grenzen. De gegevens zijn bruikbaar voor hotspot-/opwarmvergelijking en latere thermische kalibratie; er zijn geen elektrische of thermische packparameters automatisch mee ingevuld.

## Nieuwe Elo-bronnen uit 2025, gecombineerd met aero uit 2026

De gebruiker heeft deze combinatie expliciet gevraagd. De app biedt een aparte setup **Elo 2025 + aero 2026** en bewaart seizoen, bronbestand en rekenmethode bij de overgenomen velden. Bestaande eigen invoer wordt bij het installeren van deze referentiesetup niet overschreven.

- **293,02 V klemspanningsreferentie**: mediaan van de som van drie expliciete BMS-segmentspanningen in `LORA_dashboard.html`, 24 oktober 2025. De secondegebalanceerde mediaan is circa 292,90 V; beschouw dit als ongeveer 293 V. Geen fabrikantnominaal, OCV of veiligheidslimiet. Vdc Bus wijkt typisch circa 12,4 af en BMS-kanalen bevatten artefacten.
- **17,05 °C begintemperatuurreferentie**: gemiddelde van drie segmentgemiddelden, vervolgens medianen per seconde en over de eerste tien volledige seconden van `LORA_dashboard_first_tests.html` (13:24:32–13:24:41). Historische gemiddelde referentie, geen hotspot of BMS-limiet.
- De gekozen spanning en temperatuur zijn een vergelijkingsscenario, geen replay van één startmoment. De `first_tests`-export overlapt vrijwel geheel met de hoofdlog en is geen onafhankelijke tweede test.
- `TSCurrent` is in beide exports volledig null. Vermogen, kWh, bruikbare accucapaciteit, packweerstand en DC-stroomlimieten zijn daarom niet afgeleid. Onbevestigde eenheden van Speed Actual, Iq, T Motor en AMSTemp zijn niet naar rpm/km/u, Nm, A of °C opgewaardeerd.

`busVoltage` is een afzonderlijke invoer voor een **constante klemspanningsbenadering**. Zonder bekende OCV volgt modelstroom uit P/V; er wordt geen OCV/SOC-spanningsafname of extra I×R-spanningsval geconstrueerd. Een expliciete `packVoltage` heeft voorrang. Als de gebruiker later een elektrische weerstand toevoegt, kunnen I²R-verliezen worden berekend; dat is geen gemeten spanningsval. Dit verandert geen onbekende hardwarelimieten in meetwaarden.

Het Excelbestand `Testen_ETEC_Koeling_inverter.xlsx`, sheet `Bamocar test 25-02`, bevat BAMOCAR 700-100-benchtests: **93 V benchvoeding**, fasestromen **14,85–43,85 A rms**, pompstanden en ruwe temperatuur-/deratingobservaties. Deze zijn als testreferenties in Elo opgenomen. 93 V wordt niet als tractiespanning gebruikt; A rms is geen DC-packstroom. Ruwe koppels/temperaturen zijn niet naar Nm/°C geconverteerd. Pompvoedingsspanning, controllerconfiguratie en eenduidige tijdnotatie ontbreken; geen rendement of thermische coëfficiënt gefit. De [UNITEK-uitleg](https://www.unitek-industrie-elektronik.de/wp-content/uploads/FAQ_EN.pdf) bevestigt dat de conversies controllerconfiguratie nodig hebben; voorbeeldconstanten zijn niet overgenomen.

Samenvattingen met bron-/celverwijzingen: `dist/data/elo-previous-season-telemetry.json` en `dist/data/elo-previous-season-inverter.json`. De ruwe HTML's, eventuele locatiegegevens en originele Excel blijven buiten de websitebron. De uitbreiding is getest met 33 reken-/datacontroles.

## FS 2026/2027 · Planned

Derde, onafhankelijk selecteerbare ontwerpauto op basis van Design Meeting 30 augustus 2026. Nieuwe CFD blijft gelijk aan updated; 251 kg zonder rijder (alleen +8 kg aandrijflijn), 75 kg rijder, 357 V maximum als constante referentie, 3,62 kWh ontwerp-capaciteit voorlopig als bruikbaar, 2 × EMRAX 208/DTI/gearbox. Aannames: 130 A totaal DC, 300 A AC per inverter (documentatie), 108 Nm somkoppel, 4,8 reductie, 90% accu-naar-wielrendement, 95% transmissie, 41,769 kW wielplafond. Regeneratie standaard 0 kW, optioneel 10 kW. Geen gemeten complete auto; aslasten en overige massaverschillen onbekend. Beide eerdere auto's blijven ongewijzigd.

De25/26-pre gebruikt sinds gebruikerskeuze13 december2026 zijwaartse μ1,01 en longitudinale μ0,90. Dit is een voorlopig afstemmingsscenario met bronlabel Aanname. Migratiev9 past alleen deze twee velden van de ingebouwde25/26-preset en de actieve25/26-werksetup aan; eigen opgeslagen kopieën en andere auto’s blijven behouden.

Alle auto’s en bestaande opgeslagen setups gebruiken nu dezelfde gebruikerskeuze: zijwaartse μ1,01 en longitudinale μ0,90. Migratiev10 wijzigt alleen deze gripvelden en hun herkomst; overige invoer blijft behouden. Ook24 car en de diagnostische modellen gebruiken deze vergelijkingsconditie, met hun oorspronkelijke modelgrip als broncontext. Dit zijn gekozen aannames, geen bandenmetingen.

Alle auto’s en bestaande opgeslagen setups gebruiken85% DC-naar-wielrendement op gebruikerskeuze. Migratiev11 past dit rendement aan en rekent alleen het aantoonbaar uit DC-spanning/stroom afgeleide wielvermogensplafond opnieuw. Een los opgegeven mechanisch wielvermogen en het koppelafgeleide oude modelvermogen blijven onafhankelijk; overige invoer, inclusief een ingestelde56-km/u-limiet, blijft behouden.

Rijhoogte chassis:50,1 mm voor alle auto’s op gebruikersopgave. Apart optioneel Mech-veld, niet gelijk aan CG-hoogte. Meetpunt, as en belastingstoestand nog onbekend. De gebruiker bevestigt dat de bestaande downforce en drag al bij50,1 mm horen. Deze aero is dus al actief; geen extra correctie en geen verandering in rondetijd. Voor andere rijhoogtes ontbreken nog aero-metingen. Migratiev13 verduidelijkt alleen deze bronvermelding en behoudt andere instellingen. Migratiev12 vult alleen deze rijhoogte en bronvermelding in bestaande setups aan.


FSG 2023 en endurance
- Nieuwe baan: **fsg 2023 track**, met rijder, rechtsom,1.220 m en18 ronden. Nagetekend uit figuur5, Pires/Fernandes/Costa Branco (2024), doi:10.20944/preprints202411.1016.v1, CC BY4.0. Bouwscript en228 ankers bewaren de afleiding. Geen originele GPS-/kegeldata. De overige tracks blijven behouden.
- Bronverschil blijft zichtbaar: sectie2.3 noemt1.220 m; figuur8 noemt22.155 m. Het gekozen model is18×1.220=21.960 m, geen ongemerkte schaalcorrectie.
- Optioneel Geavanceerd-scenario: Δμ en opwarmafstand bij Mech. De knop probeert de gebruikershypothese +0,10 voor μy én μx, lineair over één ronde (aanname); koude startwaarden blijven de bestaande1,01 en0,90. Geen gemeten temperatuurmodel, slijtage of afkoeling. Geen wijzigingen aan opgeslagen autopresets. Constante grip is direct terug te kiezen.
- De opwarmafstand loopt door tussen ronden. Een opwarmronde wordt voor de solver ontvouwen om geen kunstmatige terugkeer naar koude grip bij de finish af te dwingen. Pack-SOC/thermiek blijven gekoppeld indien data beschikbaar is.
- Endurance-afstand tegen verstreken tijd, rondetijden, energie en μ. Optionele rijderswisselduur bij Elo voegt uitsluitend kloktijd toe; geen pitenergie, bandenafkoeling, rem-/herstartmodel, verkeer of straffen. Zonder ingevoerde duur wordt geen pauze verzonnen. Het QSS-model gebruikt vliegende ronden.
- De publicatie motiveert gevalideerde segmenttijd/-energie, bruikbare capaciteit en toestandsterugkoppeling. Het bicycle-/sliphoekmodel en optimalisatiealgoritme zijn niet geïmplementeerd zonder bijbehorende teamdata. FST12-voertuigwaarden, efficiëntie en tijden zijn niet naar onze auto gekopieerd. +0,10 μ is geen conclusie uit het artikel.
- Let op de bronkwaliteit: tabel7 noemt1,4% tijdsafwijking, maar de getoonde1522,1 en1574,6 s verschillen circa3,45%. We nemen die validatieclaim niet over voor ons model.


Nieuwste gebruikerscorrectie: Germany-kaart heet FS Germany2025 en is1.220 m; Spain is ook1.220 m. Germany-lengterevisie3 en Spain-revisie2 vervangen eerdere lokale schalen eenmalig. FSG2023 blijft1.220 m. Alle auto’s en bestaande setups krijgen koude μy1,05 en μx0,95 (migratiev14); optionele Δμ0,10 geeft warm1,15 en1,05. Dit zijn gekozen scenario’s, geen bandenmetingen. Warmte-instellingen, vermogens, rijhoogte en de56-km/u-testlimiet blijven behouden. Ook het basisremmodel gebruikt nu expliciet de longitudinale μx als deze is ingevuld.


Weergavenamen op gebruikersverzoek:2024 auto sim →2026 auto →2026-2027 progressie auto →2027 geplande auto. Dit zijn namen; bronseizoenen blijven intact. Migratiev15 hernoemt alleen bekende standaardnamen en behoudt eigen namen, IDs en alle simulatiedata. Keuzelijsten, voertuigkaarten en vergelijking volgen datumvolgorde. Circuits: acceleratie, skidpad, endurance met rijder alfabetisch, driverless-banen alfabetisch, overige eigen banen.
