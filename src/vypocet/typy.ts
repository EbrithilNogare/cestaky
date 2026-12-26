/**
 * Datum „2027-01-31“ a čas „08:30“. Úplný údaj je vždy v českém čase, i když ho uživatel zadává v místním.
 * Neúplný zůstává tak, jak byl napsaný.
 */
export type Cas = { d: string; t: string; /** Předvyplnila aplikace, uživatel nepotvrdil. */ auto?: boolean; /** Uživatel ho zadává v českém čase, i když je jinde. */ cesky?: boolean; /** Předvyplněný návrat spočítaný z délky cesty tam. */ podleTam?: boolean; /** Vybrané pásmo ve státě, kde jich je víc. */ zona?: string }
export type Bod = { misto: string; cas: Cas }
/** Vjezd do státu. Prázdný stát u cesty tam znamená cílový stát. */
export type Hranice = { id: string; stat: string; cas: Cas; odhad: boolean }
/** Let. Stát je tam, kde letadlo přistane. */
export type Let = { id: string; stat: string; odlet: Cas; prilet: Cas }
export type Preruseni = { id: string; od: Cas; do: Cas; duvod: string }
export type Cast = 'cz' | 'za'
export type Jidla = { s?: boolean; o?: boolean; v?: boolean; sKde?: Cast; oKde?: Cast; vKde?: Cast }
export type DruhVydaje = 'jizdne' | 'ubytovani' | 'mhd' | 'vedlejsi'
export type Oblast = 'cz' | 'evropa' | 'svet'
export type Vydaj = { id: string; druh: DruhVydaje; popis: string; datum: string; castka: string; mena: string; zaPreruseni: string; noci: string; /** Prázdná = podle cílového státu. */ oblast: Oblast | ''; /** Souhlas nadřízeného s cenou nad limit. */ souhlas: boolean; souhlasil: string; /** Noci spočítala aplikace, uživatel nepotvrdil. */ nociAuto?: boolean }
export type Palivo = 'ba95' | 'ba98' | 'nafta' | 'elektrina_kwh' | 'jine'
export type Jizda = { id: string; datum: string; popis: string; km: string; kmZahr: string; /** Převzato z cesty tam, uživatel nepotvrdil. */ kmAuto?: boolean }
export type Auto = {
  pouzito: boolean
  rezim: 'zadost' | 'souhlas'
  vozidlo: 'osobni' | 'jednostopa' | 'nakladni'
  prives: boolean
  palivo: Palivo
  spotreba: string
  jizdy: Jizda[]
  /** Ceny z dokladů oddělené mezerou nebo středníkem. */
  dokladyCR: string
  dokladyZahr: string
  menaZahr: string
  jizdne: string
}
export type Zpusob = 'zeme' | 'letadlo'
export type Doprava = 'auto' | 'vlak' | 'autobus' | 'letadlo'
/** Kapesné jen se schválením před cestou. Procento státu má přednost před procentem cesty. */
export type Kapesne = { schvaleno: boolean; schvalil: string; procento: string; staty: Record<string, string> }
/** Nabízené hodnoty, jinak jde zadat libovolné procento do 40. */
export const PROCENTA_KAPESNEHO = ['40', '30', '20', '12', '10', '6']
export type StavCesty = 'nova' | 'zkontrolovana' | 'proplacena'
export const STAVY: Record<StavCesty, string> = { nova: 'Nová', zkontrolovana: 'Zkontrolovaná', proplacena: 'Proplacená' }
export type Cesta = {
  id: string
  stav: StavCesty
  /** Výplata, která vyšla odesílateli odkazu, například „CZK 1500.00;EUR 45.00“. */
  prislo: string
  /** Číslo cestovního příkazu. */
  cislo: string
  jmeno: string
  ucel: string
  zahranicni: boolean
  dopravaTam: Doprava
  dopravaZpet: Doprava
  /** Dopravu zpět vybral uživatel, už se neřídí cestou tam. */
  zpetRucne: boolean
  start: Bod
  cil: Bod
  cilStat: string
  zpet: Bod
  konec: Bod
  hraniceTam: Hranice[]
  /** Poslední položka je vždy návrat do ČR. */
  hraniceZpet: Hranice[]
  letyTam: Let[]
  letyZpet: Let[]
  preruseni: Preruseni[]
  jidla: Record<string, Jidla>
  /** Ruční volba státu pro den se shodnou dobou nebo s noclehem cestou. */
  statDne: Record<string, string>
  vydaje: Vydaj[]
  auto: Auto
  kapesne: Kapesne
  zaloha: { castka: string; mena: string; datum: string }
  /** Ručně opsaný kurz ČNB. Platí jen pro den, ke kterému byl zadaný. */
  kurzy: Record<string, { kurz: string; mnozstvi: string; datum: string }>
  upraveno: string
}
export type FiremniPravidla = {
  id: string; od: string; do: string
  stravne: [string, string, string]
  kraceni: [string, string, string]
  procentoZahr: string
  km: string
}
export type Nastaveni = {
  sfera: 'soukroma' | 'verejna'
  odhadHodin: string
  tranzitCil: boolean
  hotelPriPreruseni: boolean
  /** Nejvyšší cena ubytování za noc: Česko v Kč, jinak v EUR. */
  limity: Record<Oblast, string>
  firma: FiremniPravidla[]
  jmeno: string
  auto: { vozidlo: Auto['vozidlo']; palivo: Palivo; spotreba: string }
}
export const CZ = 'cz'
