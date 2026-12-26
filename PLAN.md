# Cesťáky: plán aplikace pro výpočet cestovních náhrad

Stav k 24. 12. 2026. Aplikace je podle tohoto plánu naprogramovaná v `cestaky.html`, popis je v [README.md](README.md). Zbývá kontrola v Safari a Firefoxu, kontrola účetní a ověření novely zákoníku práce (kap. 8).

## 1. Co má vzniknout

Webová stránka, která se neinstaluje. Uživatel ji otevře v prohlížeči, vyplní pracovní cestu do formuláře a dostane vyúčtování. Data zůstávají jen v jeho počítači.

**Uživatel zadá** časy a místa cesty tam i zpět, druh dopravy, poskytnutá jídla, přerušení cesty a výdaje.
**Aplikace vrátí** stravné po dnech se zdůvodněním, ostatní náhrady, součty podle měn, přepočet na Kč a výstup k tisku nebo do PDF.

**Souběh let 2026 a 2027:** v roce 2027 se budou odevzdávat i cestovní příkazy z roku 2026. Aplikace proto od první verze obsahuje sazby obou let včetně změn během roku 2026. Podrobnosti jsou v kap. 3.7.

Mimo rozsah: účty a server, schvalování, více cest v jednom dni, návštěva člena rodiny (§ 161 a 168), cesta do místa bydliště (§ 163 odst. 6), práce v zahraničí (§ 172), paušály (§ 182), posádky plavidel a daňové posouzení nadlimitních náhrad.

## 2. Kde se zadání liší od zákona

| Zadání | Co říká předpis | Řešení v aplikaci |
|---|---|---|
| Při průjezdu Německem a Rakouskem do Itálie platí italská sazba hned od českých hranic, německá jen při noclehu. | Rozhoduje stát, kde zaměstnanec strávil **v daném kalendářním dni nejvíce času** (§ 170 odst. 2). Nocleh není kritérium. Článek v časopise ČSSZ proto požaduje časy všech přechodů hranic. | **Rozhodnuto: počítá se podle zákona.** Přepínač „tranzit počítat sazbou cílového státu“ zůstane v nastavení, ve výchozím stavu vypnutý. Když je zapnutý a výsledky se liší, aplikace ukáže obě částky. |
| Na české hranice se počítají 2 hodiny. | Rozhoduje skutečná doba přechodu hranice, kterou zaměstnanec oznámí (§ 154). | Předvyplnit odjezd + 2 h a u návratu příjezd − 2 h. Pole jde přepsat a je označené „odhad“, dokud ho uživatel nepotvrdí. Délku odhadu lze změnit v nastavení. |
| Letecká cesta vzniká odletem. | Odletem z ČR vzniká nárok na **zahraniční** stravné. Pracovní cesta začíná už odjezdem na letiště a tato doba se počítá do tuzemského stravného. | U letu zadat navíc začátek a konec celé cesty. |
| U přerušení stačí datum. | Nárok končí ukončením výkonu práce a obnovuje se jeho začátkem, případně jinak podle předchozí dohody (§ 163 odst. 5, § 170 odst. 6). | Zadává se datum **i čas**. Volný víkend bez dohodnutého přerušení se nekrátí. |
| Hotel se během přerušení neproplácí. | Zaměstnavatel ho proplatit nemusí (§ 162 odst. 2). | Výchozí je neproplatit, jde změnit. |
| Vlastní auto: amortizace a palivo. | Platí, když auto použije **na žádost** zaměstnavatele. Pokud jen **se souhlasem**, náleží cena jízdného určeným hromadným prostředkem (§ 157 odst. 2 a 3). | Volba „na žádost / se souhlasem“. |
| Sazby stanoví ministerstvo sociálních věcí. | Tuzemské sazby, km a paliva stanoví MPSV, zahraniční stravné Ministerstvo financí. | Dva zdroje, oba se mění k 1. 1. a mimořádně i během roku. |

## 3. Pravidla výpočtu

Paragrafy odkazují na zákoník práce, zákon č. 262/2006 Sb.

### 3.1 Tuzemské stravné (§ 163, § 176)

Posuzuje se každý kalendářní den zvlášť.

| Doba v kalendářním dni | 2026 | 2027 | Krácení za každé bezplatné jídlo |
|---|---:|---:|---:|
| méně než 5 h | 0 Kč | 0 Kč | – |
| 5 až 12 h včetně | 155 Kč | 162 Kč | 70 % |
| více než 12 h, nejvýše 18 h | 236 Kč | 245 Kč | 35 % |
| více než 18 h | 370 Kč | 385 Kč | 25 % |

- Pro soukromé zaměstnavatele jsou to minima. Pro veřejnou sféru platí rozpětí, horní hranice jsou 185 / 284 / 442 Kč pro rok 2026 a 192 / 296 / 460 Kč pro rok 2027.
- Krácení se sčítá, výsledek nesmí klesnout pod nulu. Při 3 jídlech a cestě nad 18 h zbývá 25 %.
- Procenta krácení jsou v soukromé sféře maxima. Platí, pokud zaměstnavatel předem neurčil nižší. V nastavení půjdou snížit.
- Bezplatné jídlo má charakter snídaně, oběda nebo večeře a zaměstnanec na ně nepřispívá.
- **Cesta přes 2 kalendářní dny (§ 163 odst. 4):** spočítat dny odděleně i dohromady a použít výhodnější variantu. Platí jen pro tuzemské cesty, u zahraničních to vylučuje § 166 odst. 1.

### 3.2 Zahraniční stravné (§ 170, § 179)

Základní sazby všech států pro roky 2026 a 2027 jsou v [podklady/sazby.json](podklady/sazby.json).

| Doba mimo ČR v kalendářním dni | Nárok | Krácení za jídlo |
|---|---|---:|
| méně než 1 h | 0 | – |
| 1 h až 12 h včetně | 1/3 sazby | 70 % |
| více než 12 h, nejvýše 18 h | 2/3 sazby | 35 % |
| více než 18 h | celá sazba | 25 % |

- **Výjimka ve smíšeném dni:** pokud za českou část dne vznikne nárok na tuzemské stravné (alespoň 5 h), náleží třetina až při **více než 5 h** v zahraničí.
- Doba v zahraničí, za kterou nárok nevznikl, se **přičte k tuzemské době** (§ 170 odst. 4).
- V jednom dni může vzniknout tuzemské i zahraniční stravné.
- Použije se jediná sazba na den, podle státu s nejdelším pobytem.
- Soukromý zaměstnavatel může před cestou určit nižší základní sazbu, nejméně 75 % v celých jednotkách měny. Veřejná sféra sazbu snížit nesmí.
- **Kapesné (§ 180)** je dobrovolné, nejvýše 40 % zahraničního stravného. Zadání: varianty 40, 30, 20, 12, 10 a 6 % nebo vlastní procento do 40 %, jen se schválením před cestou.
  - Vyplatí se, jen když je zaškrtnuté schválení před cestou a vyplněno, kdo ho schválil. Den schválení se na přání zadavatele nezadává. Kopie cesty schválení nepřebírá.
  - Procento platí pro celou cestu a pro jednotlivé státy jde změnit.
  - Základem je stravné podle doby v zahraničí (celá sazba, 2/3, 1/3) **před** krácením za jídla, protože § 180 odkazuje na § 170 odst. 3. Zadavatel tento postup potvrdil.

### 3.3 Pořadí výpočtu pro jeden den

1. Rozdělit cestu na úseky podle státu a oříznout je na kalendářní dny.
2. Odečíst přerušení.
3. Sečíst dobu v ČR (`cr`) a mimo ČR (`za`).
4. Určit, zda `cr ≥ 5 h`. K `cr` se v tomto kroku nic nepřičítá.
5. Určit zahraniční pásmo: `za > 18` celá sazba, `za > 12` dvě třetiny, `za ≥ 1` třetina. Při `cr ≥ 5 h` třetina jen pro `za > 5`.
6. Bez zahraničního nároku nastavit `cr = cr + za` a přesunout tam i jídla ze zahraniční části.
7. Určit stát s nejdelším pobytem a jeho sazbu platnou v daný den.
8. Určit tuzemské pásmo podle výsledného `cr`.
9. Zkrátit každé stravné o jídla, která do něj patří.

### 3.4 Letadlo

- Rozhodují odlet z ČR a přílet do ČR (§ 154). V praxi se používá čas podle letového řádu. Při velkém zpoždění má být možné zadat doložený skutečný čas.
- Doba na přestupním letišti se počítá do státu přestupu.
- **Konvence aplikace, zákon ji neřeší:** let se přičte státu, kde letadlo přistane. Poslední let do ČR se přičte státu, odkud odletělo.

### 3.5 Doprava, ubytování a další výdaje

- **Jízdenky, letenky, taxi, MHD:** v prokázané výši a v měně dokladu.
- **Ubytování:** v prokázané výši, podle zadavatele nejvýš do limitu za noc: Česko 1 500 Kč, Evropa 180 EUR, zbytek světa 200 EUR. Limit × počet nocí se převede kurzem ČNB na měnu dokladu a část nad limit se neproplatí. Překročení se zobrazí červeně. Celá částka se uzná jen se zapsaným souhlasem nadřízeného, kopie cesty souhlas nepřebírá. Limity jdou změnit v Nastavení. Zákon limit nestanoví, § 162 hradí prokázané výdaje v souladu s podmínkami cesty, proto musí být limit určený před cestou (§ 153).
- **Vedlejší výdaje (§ 164):** například parkovné, dálniční známka nebo poplatky.
- **Vlastní auto na žádost zaměstnavatele:** `km × sazba + km × spotřeba / 100 × cena paliva`.

| Kč | 1. 1.–31. 5. 2026 | 1. 6.–30. 9. 2026 | 1. 10.–31. 12. 2026 | od 1. 1. 2027 |
|---|---:|---:|---:|---:|
| Osobní auto, 1 km | 5,90 | 5,90 | 5,90 | 6,00 |
| Motocykl, tříkolka, 1 km | 1,60 | 1,60 | 1,60 | 1,60 |
| Benzin 95, 1 l | 34,70 | 34,70 | 41,80 | 39,70 |
| Benzin 98, 1 l | 39,00 | 39,00 | 39,00 | 43,30 |
| Nafta, 1 l | 34,10 | 44,50 | 44,50 | 44,90 |
| Elektřina, 1 kWh | 7,20 | 7,20 | 7,20 | 6,50 |

- S přívěsem se sazba za km zvyšuje nejméně o 15 %. U nákladních aut, autobusů a traktorů je nejméně dvojnásobná.
- Cena paliva je z dokladu, při více dokladech jejich aritmetický průměr. Bez dokladu platí průměrná cena z vyhlášky. Pro LPG a CNG vyhláška cenu nemá, takže je doklad nutný.
- Spotřeba se bere z technického průkazu, přednostně hodnota pro kombinovaný provoz podle norem EU.
- Kilometry se zadávají zvlášť pro ČR a zahraničí. Palivo v cizí měně se hradí jen za kilometry mimo ČR (§ 167).

### 3.6 Měny a zaokrouhlení

- Zahraniční stravné vzniká v měně z vyhlášky (EUR, USD, GBP, CHF), nikoli vždy v místní měně. Například pro Maďarsko je to EUR.
- Kurz ČNB platí ke **dni vyplacení zálohy**. Bez zálohy ke **dni nástupu zahraniční cesty** (§ 183 a 184). O víkendu a ve svátek se použije poslední vyhlášený kurz.
- **Rozhodnutí zadavatele:** vždy se použije kurz ČNB, buď k počátku cesty, nebo ke dni, kdy zaměstnanec zálohu převzal či mu přišla na účet. Kurz ze směnárny, který § 183 odst. 4 připouští, aplikace nepoužívá.
- **Výplata podle měn (rozhodnutí zadavatele):** Kč, EUR, USD, GBP, CHF a NOK zůstávají ve své měně a příkaz má konečnou částku zvlášť za každou. Ostatní měny se převedou kurzem ČNB na koruny. Záloha se odečte v měně, ve které byla vyplacená. Hodnota všeho v Kč se uvádí jen jako kontrolní přepočet s kurzy a jejich daty.
- U každého dne se vypisuje dopočet stravného: sazba, podíl, krácení a částka v měně. Celkové stravné se uvádí vždy, i nulové.
- Pozor na množství, kurz může být za 100 nebo 1000 jednotek (HUF, JPY, IDR).
- Mezivýsledky nezaokrouhlovat. Výsledná částka v Kč se zaokrouhlí na celé koruny **nahoru**. V cizí měně zákon pravidlo nemá, použít 2 desetinná místa.
- Podle § 183 odst. 4 se doplatek nad zálohu vyplácí v Kč, pokud se strany nedohodnou jinak. Výplata v cizí měně proto předpokládá dohodu, například ve vnitřním předpisu.

### 3.7 Sazby pro roky 2026 a 2027

**O sazbě rozhoduje den cesty, ne den odevzdání.** Cesta z listopadu 2026 odevzdaná v březnu 2027 se počítá sazbami z listopadu 2026. Uživatel rok nevybírá, aplikace ho určí z dat cesty.

| Co | Období v roce 2026 | Rok 2027 |
|---|---|---|
| Tuzemské stravné | celý rok beze změny | nové od 1. 1. |
| Náhrada za km | celý rok beze změny | nová od 1. 1. |
| Paliva a elektřina | **tři období:** od 1. 1., od 1. 6. (nafta) a od 1. 10. (benzin 95) | nové od 1. 1. |
| Zahraniční stravné | celý rok beze změny | nové od 1. 1. |

- **Cesta přes Nový rok:** každý kalendářní den má sazbu svého roku. Do 31. 12. platí sazby 2026, od 1. 1. sazby 2027.
- **Auto:** každá jízda má vlastní datum a podle něj se vybere sazba za km i cena paliva. Cesta tam a zpět mohou mít různou cenu.
- **Kurz ČNB** se kvůli změně roku nemění. Pro celou cestu platí den zálohy nebo nástupu podle kap. 3.6.
- **Pravidla výpočtu** jsou pro oba roky stejná. Zákon 270/2025 Sb., který mění zákoník práce od 1. 1. 2027, se cestovních náhrad netýká.
- **Změny zahraničních sazeb od 1. 1. 2027:** Argentina 55 → 60 USD, Dánsko 65 → 70 EUR, Island 65 → 70 EUR, Izrael 65 → 70 USD, Kuvajt 45 → 50 EUR, Malajsie 45 → 50 USD, Slovensko, Slovinsko a Srbsko 40 → 45 EUR, Sýrie 60 EUR → 55 USD, Velká Británie 45 → 50 GBP, neuvedená území 35 → 40 EUR.
- **Některá území mění zařazení.** Bermudy, Gibraltar, Hongkong, Macao a francouzská zámořská území měly v roce 2026 vlastní řádek, v roce 2027 patří pod mateřský stát. Například Gibraltar měl 40 EUR, nově má britských 50 GBP. Portoriko přechází z Karibiku (60 USD) pod USA (70 USD). Sazba se proto hledá pro konkrétní den, nejdřív podle `id` a potom v seznamu `zahrnuje`.
- **Chybějící sazba:** pro den bez sazeb, například v roce 2025 nebo 2028, aplikace výpočet zastaví a oznámí to. Nikdy nepoužije sazbu jiného období.
- **Nová vyhláška:** uživatel vloží text zkopírovaný z webu, aplikace přečte sazby, číslo a účinnost, ukáže rozdíly a po potvrzení je přidá. Změnu jednoho čísla během roku jde opsat ručně. Měsíc před koncem platnosti sazeb aplikace upozorní. Sama vyhlášky z internetu nestahuje.
- **Další roky a mimořádné změny:** nové období se přidá, staré se nemaže ani nepřepisuje. Aplikace umí načíst nový soubor sazeb v nastavení a před načtením zkontroluje, že se období nepřekrývají a nemají mezery.

## 4. Obrazovky

1. **Moje cesty:** seznam, nová cesta, kopie, smazání s potvrzením, záloha a obnova dat.
2. **Formulář cesty** na jedné stránce:
   - **Základ:** číslo cestovního příkazu (nepovinné, kopie cesty ho nepřebírá), jméno, účel, tuzemská / zahraniční, letadlo / auto / vlak / autobus.
   - **Cesta tam:** místo, datum a čas odjezdu, místo, datum a čas příjezdu.
   - **Zahraniční pozemní cesta:** přechod české hranice (předvyplněno + 2 h) a tlačítko „přidat další hranici“ se státem a časem.
   - **Letecká cesta:** odlet, přílet a tlačítko „přidat přestup“.
   - **Cesta zpět:** stejná pole, předvyplněná opačným směrem.
   - **Přerušení:** žádné až několik, vždy od–do s časem a důvodem.
   - **Jídla:** tabulka dnů se zaškrtnutím snídaně, oběda a večeře. Ve smíšeném dni se u jídla volí ČR / zahraničí. Tlačítko „snídaně každý den“.
   - **Výdaje a auto, záloha a kurz.**
3. **Výsledek**, průběžně přepočítávaný vedle formuláře. Každý den ukáže hodiny v ČR a v zahraničí, stát, pásmo, sazbu, krácení, částku, odkaz na paragraf a **použitou vyhlášku s obdobím platnosti**. U cesty přes Nový rok je předěl mezi roky zřetelně vyznačený.
4. **Tisk:** jedna až dvě strany A4 s podpisy zaměstnance a schvalujícího.
5. **Kapesné:** přehled částek pro všechny státy a všechna procenta podle období.
6. **Nastavení:** soukromá / veřejná sféra, vlastní sazby a krácení, odhad na hranici, pravidlo tranzitu, údaje o autě, přehled sazeb podle období a načtení nového souboru sazeb. Vlastní sazby firmy mají také platnost od–do.

**Navazování časů:** zadaný čas se přenese do navazujícího pole (odjezd na letiště → odlet → přílet → příjezd do cíle). Hodnota zadaná uživatelem se nepřepíše. Mezi příjezdem do cíle a odjezdem zpět se nepřenáší nic. **Barvy:** modře to, co doplnila aplikace nebo co zbývá doplnit, černě zadané údaje, světle šedě nápovědy v prázdných polích.

Texty jsou česky, čas ve 24hodinovém formátu. Písmo a pole velká, chyby popsané přímo u pole. Musí fungovat i na mobilu a jen s klávesnicí.

Kontroly vstupů: návaznost časů, přerušení uvnitř cesty, chybějící sazba pro daný rok, chybějící kurz, jídlo mimo dobu cesty (jen varování podle obvyklé doby: snídaně 5–10 h, oběd 11–15 h, večeře 17–22 h) a nepotvrzený odhad hranice.

Rychlost cesty se hlídá hrubě a bez internetu (`src/vypocet/doba.ts`): let, cesta tam a cesta zpět kratší než polovina nejrychlejšího odhadu vyvolají varování. Odhad vychází ze vzdušné vzdálenosti přibližných souřadnic (`src/data/mista.ts`), po zemi × 1,25 a 110 km/h, letadlem 800 km/h a 30 minut navíc. U vlastního auta se s dobou na cestě porovnávají i zadané kilometry. Neznámé místo v Česku se podle vzdálenosti nehlídá. Záporná doba je chyba.

## 5. Technické řešení

- **TypeScript, Preact, Vite, Vitest**. Výstupem je jediný soubor `cestaky.html` (`vite-plugin-singlefile`), který funguje po dvojkliku i bez internetu.
- **Výpočet je oddělený od obrazovek** jako čisté funkce v `src/vypocet/`. Vrací částky i zdůvodnění.
- **Sazby jsou data** s platností od–do, zvlášť pro tuzemské stravné, km, paliva a zahraniční stravné. Výpočet je vybírá funkcí `sazbaKeDni(druh, datum)` a nikde nepracuje s „aktuálním rokem“ ani s dnešním datem.
- **Peníze:** nepoužívat desetinná čísla v plovoucí čárce. Počítat ve zlomcích nebo celých číslech a zaokrouhlit až na konci.
- **Ukládání:** `localStorage` s číslem verze dat. Prohlížeč může data smazat a jsou vázaná na jeden prohlížeč i umístění souboru, proto je export a import JSON **povinný** a aplikace zálohu připomíná.
- **Kurzy ČNB:** API ČNB nejde volat přímo ze stránky, neposílá hlavičku CORS (ověřeno 24. 12. 2026). První verze proto nabídne ruční zadání, odkaz na kurzovní lístek a vložení jeho zkopírovaného textu, i ke zpětnému datu. Pro příkazy z roku 2026 lze po 31. 12. přibalit [roční soubor kurzů ČNB 2026](https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/rok.txt?rok=2026). Nepoužívat cizí proxy.
- **Čas:** v zahraničí se zadávají **místní časy**, jak jsou na letence, a aplikace je převede na český čas. U států s více pásmy se vybírá město. Uložené časy, výpočet i dělení na dny jsou v českém čase. Změna letního času se u nočních cest jen ohlásí upozorněním.
- **Soukromí:** žádná analytika ani požadavky na internet.

```
src/vypocet/   useky.ts  tuzemske.ts  zahranicni.ts  auto.ts  meny.ts  cesta.ts
src/data/      sazby.json
src/ui/        seznam, formulář, výsledek, tisk, nastavení
src/uloziste/  uložení, export, import, migrace
test/          příklady z kapitoly 7
```

## 6. Postup prací

1. **Základ:** projekt, typy, načtení `podklady/sazby.json`. *Hotovo:* sestaví se jeden HTML soubor, který se otevře z disku, a `sazbaKeDni` vrací správné hodnoty pro 31. 5., 1. 6., 30. 9., 1. 10. a 31. 12. 2026 i 1. 1. 2027.
2. **Výpočet stravného:** tuzemské, zahraniční, smíšené dny, přerušení. *Hotovo:* procházejí všechny příklady z kap. 7 a testy hranic 1, 5, 12 a 18 h.
3. **Auto, výdaje, měny, záloha.** *Hotovo:* procházejí příklady I, N a testy zaokrouhlení i kurzů za 100 jednotek.
4. **Formulář a průběžný výsledek.** *Hotovo:* příklady C, D, E, G, L a M jdou zadat ručně a výsledek sedí.
5. **Ukládání, export a import.** *Hotovo:* data přežijí zavření prohlížeče a obnoví se ze zálohy.
6. **Tisk a závěrečná kontrola** v Chrome, Safari, Firefoxu a na mobilu. *Hotovo:* vyúčtování zkontroloval člověk, který dnes cesťáky počítá.

Později: převod místních časů, seznam oblíbených tras, více cest v jednom dni.

## 7. Kontrolní příklady

Příklady A až J používají sazby 2027, K až N ověřují rok 2026 a přechod mezi roky. Všude soukromá sféra a nejvyšší krácení. Vypočteno pomocným skriptem podle kap. 3.3.

| | Situace | Očekávaný výsledek |
|---|---|---|
| A | ČR, 8:00–17:00, oběd zdarma | 162 × 30 % = **48,60 Kč** |
| B | ČR, 20:00–04:00 druhého dne | odděleně 0, dohromady 8 h: **162 Kč** |
| C | ČR, 3 dny: od 10:00, celý den, do 15:00, snídaně 2. a 3. den | 245 + 288,75 + 159,25 = **693 Kč** |
| D | Letadlem do Itálie: odjezd 6:00, odlet 10:00. Třetí den přílet 18:00, konec 20:00 | 36,67 + 55 + 36,67 = **128,33 EUR**, tuzemské 0. Přesně 18 h jsou 2/3. |
| E | Autem do Itálie: odjezd 12:00, hranice ČR 14:00, Rakousko do 20:00, pak Itálie. Jen první den | zákon: Rakousko 45 / 3 = **15 EUR**. Firemní pravidlo: 55 / 3 = **18,33 EUR** |
| F1 | Rakousko: v jednom dni 9 h v ČR a 4 h v zahraničí | zahraniční 0, tuzemské za 13 h: **245 Kč** |
| F2 | Totéž, ale 6 h v zahraničí | **162 Kč + 15 EUR** |
| G | Itálie: přerušení od pátku 17:00 do pondělí 8:00 | pátek 36,67, víkend 0, pondělí 36,67: **73,33 EUR** |
| H | Itálie, 3 jídla: celý den / 14 h. Dvě jídla při 10 h | **13,75 EUR / 0**. Při 10 h **0** |
| I | Vlastní auto v ČR na žádost, 400 km, 6,5 l/100 km, benzin 95 bez dokladu | 2 400 + 1 032,20 = 3 432,20, k výplatě **3 433 Kč** |
| J | 8 h v ČR a 45 min v zahraničí | zahraniční 0, tuzemské za 8 h 45 min: **162 Kč** |
| K | Jako A, ale cesta z listopadu 2026 odevzdaná v březnu 2027 | 155 × 30 % = **46,50 Kč** |
| L | ČR, od 30. 12. 2026 10:00 do 2. 1. 2027 15:00, bez jídel | 236 + 370 + 385 + 245 = **1 236 Kč** |
| M | Slovensko, 30. 12. 2026 až 2. 1. 2027: v zahraničí 14 h, 24 h, 24 h a 16 h, tuzemská část pod 5 h | 26,67 + 40 + 45 + 30 = **141,67 EUR** |
| N | Jako I, ale jízda 20. 9. 2026 a jízda 20. 10. 2026 | 3 262,20, k výplatě **3 263 Kč**. V říjnu 3 446,80, k výplatě **3 447 Kč** |

Součty se zaokrouhlují až nakonec, proto D není 128,34 ani G 73,34.

## 8. Výkladové nejasnosti

U těchto bodů zákon nedává jednoznačnou odpověď nebo se mi výklad nepodařilo ověřit. Aplikace použije uvedené výchozí řešení a zobrazí ho v nápovědě. Před ostrým použitím je má potvrdit účetní.

1. **Dvoudenní tuzemská cesta s jídly zdarma:** porovnávají se částky **po** krácení. Odborná odpověď na tuto otázku je placená, takže ji neznám.
2. **Dvoudenní cesta přes Nový rok počítaná dohromady:** použije se sazba dne nástupu a zobrazí se upozornění.
3. **Jídla ve smíšeném dni:** krátí jen to stravné, v jehož části dne byla poskytnuta.
4. **Doba letu a časová pásma:** podle kap. 3.4 a 5.
5. **Stejně dlouhý pobyt ve dvou státech:** vybere uživatel, předvyplní se cílový stát.
6. **Snídaně v ceně hotelu:** pokud ji platí zaměstnavatel, považuje se za bezplatnou.
7. **Připravovaná novela zákoníku práce** (sněmovní tisk 300) čeká v Senátu a platit může nejdříve od 1. 2. 2027. V dostupných shrnutích změna cestovních náhrad není, úplný text jsem ale nečetl. Před dokončením ověřit.

## 9. Co rozhodne zadavatel

1. **Tranzit: rozhodnuto 24. 12. 2026, výchozí je zákon** (§ 170 odst. 2). Firemní pravidlo může vyjít níže než zákonný nárok, například při cestě přes Německo (50 EUR) do Rakouska (45 EUR).
2. **Typ zaměstnavatele:** soukromá firma, nebo státní či příspěvková organizace? Plán počítá se soukromou firmou.
3. **Vnitřní předpis:** má firma vlastní sazby stravného nebo krácení? Plán počítá s těmi ze zákona.

Body 2 a 3 zůstávají otevřené. Programovat lze začít i bez odpovědí, oba jsou v nastavení.

## 10. Zdroje

- [Zákoník práce, § 151–189](https://www.zakonyprolidi.cz/cs/2006-262)
- [Vyhláška 301/2026 Sb.](https://www.zakonyprolidi.cz/cs/2026-301): tuzemské sazby 2027
- [Vyhláška 283/2026 Sb.](https://www.zakonyprolidi.cz/cs/2026-283): zahraniční stravné 2027, včetně zařazení závislých území
- [Vyhláška 573/2025 Sb.](https://ppropo.mpsv.cz/vyhlaska_573_2025) a změny [78/2026](https://www.zakonyprolidi.cz/cs/2026-78) a [175/2026](https://www.zakonyprolidi.cz/cs/2026-175): tuzemské sazby 2026
- [Vyhláška 489/2025 Sb.](https://ppropo.mpsv.cz/vyhlaska_489_2025): zahraniční stravné 2026
- [Historie znění zákoníku práce](https://www.zakonyprolidi.cz/cs/2006-262/historie) a [vyhlášky 489/2025 Sb.](https://www.zakonyprolidi.cz/cs/2025-489), která měla v roce 2026 jediné znění
- [Stav novely zákoníku práce](https://benefitprohr.benefit-plus.cz/cz/magazin/novela-zakoniku-prace-mesic-pred-lednem) k 23. 12. 2026
- [Příručka MPSV: zahraniční cesty](https://ppropo.mpsv.cz/xxii23cestovninahradyprizahranic), [společná ustanovení](https://ppropo.mpsv.cz/xxii4spolecnaustanoveniocestovni)
- [M. Salačová, Národní pojištění 4/2018 (ČSSZ)](https://www.cssz.cz/documents/20143/189660/NP_4_2018_27.pdf/0b55f705-7c03-7371-b829-23c319d32d12): více států, přestupy, kurzy, zaokrouhlení. Odborný názor, není závazný.
- [Kurzy ČNB](https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/)

Text zákoníku práce na webu ještě uvádí částky pro rok 2026. Pro rok 2027 platí částky z vyhlášky 301/2026 Sb.
