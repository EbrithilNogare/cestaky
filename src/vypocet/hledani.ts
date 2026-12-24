export const bezDiakritiky = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

export type Moznost = { id: string; nazev: string; /** Další názvy, pod kterými ji lidé hledají. */ jinak?: string }
/** Nejdřív názvy, které tak začínají, pak další slova, jiné názvy a nakonec cokoli uvnitř. */
export function najdi<T extends Moznost>(moznosti: T[], dotaz: string): T[] {
  const q = bezDiakritiky(dotaz)
  if (!q) return moznosti
  const slovo = (t: string) => t.split(/[^a-z0-9]+/).some((_, i, a) => a.slice(i).join(' ').startsWith(q.replace(/[^a-z0-9]+/g, ' ')))
  const poradi = (m: T) => {
    const n = bezDiakritiky(m.nazev), j = bezDiakritiky(m.jinak ?? '')
    return n === q ? 0 : n.startsWith(q) ? 1 : j.split(' ').includes(q) ? 2 : slovo(n) ? 3 : slovo(j) ? 4 : n.includes(q) || j.includes(q) ? 5 : 9
  }
  return moznosti.map(m => ({ m, p: poradi(m) })).filter(x => x.p < 9).sort((a, b) => a.p - b.p).map(x => x.m)
}

const mezery = (s: string) => s.trim().replace(/\s+/g, ' ')
/** Kód měny velkými písmeny, jiný text beze změny. */
export const vlastniMena = (t: string) => /^[a-z]{3}$/i.test(t.trim()) ? t.trim().toUpperCase() : mezery(t)
/** Česko v seznamu zahraničních sazeb není, ale uživatel ho může napsat. */
export const vlastniStat = (t: string) => ['cz', 'cr', 'cesko', 'ceska republika'].includes(mezery(bezDiakritiky(t))) ? 'cz' : mezery(t)
/** Nalezené položky a nakonec přesně to, co uživatel napsal, pokud to v seznamu není. */
export function nabidni(moznosti: Moznost[], text: string, vlastni?: (t: string) => string): (Moznost & { vlastni?: boolean })[] {
  const nalezene = najdi(moznosti, text), id = vlastni?.(text)
  if (!id || moznosti.some(m => m.id === id || bezDiakritiky(m.nazev) === bezDiakritiky(id))) return nalezene
  return [...nalezene, { id, nazev: mezery(text), vlastni: true }]
}

/** Měny v oběhu podle ISO 4217, vpředu nejčastější. */
const KODY = `CZK EUR USD GBP CHF NOK PLN HUF SEK DKK
AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CLP CNY COP CRC CUP CVE DJF DOP DZD EGP ERN ETB FJD FKP GEL GHS GIP GMD GNF GTQ GYD
HKD HNL HTG IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NPR NZD OMR
PAB PEN PGK PHP PKR PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX UYU UZS VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW ZWG`.split(/\s+/)
export const znamaMena = (m: string) => KODY.includes(m)
const nazvy = new Intl.DisplayNames('cs', { type: 'currency', fallback: 'none' })
export const MENY: Moznost[] = KODY.map(id => { const n = nazvy.of(id); return { id, nazev: n ? `${id} – ${n}` : id } })

const JINAK: Record<string, string> = {
  'spojene-staty-americke': 'usa us amerika', 'velka-britanie': 'uk gb anglie skotsko wales', nizozemsko: 'holandsko', 'spojene-arabske-emiraty': 'sae uae dubaj abu dhabi',
  'korejska-republika': 'jizni korea', 'korejska-lidove-demokraticka-republika': 'severni korea',
}
export const jineNazvy = (id: string) => Object.hasOwn(JINAK, id) ? JINAK[id] : ''
const CASTE = ['slovensko', 'nemecko', 'rakousko', 'polsko', 'italie', 'madarsko', 'francie']
export function moznostiStatu(staty: { id: string; nazev: string }[]): Moznost[] {
  const caste = CASTE.map(c => staty.find(s => s.id === c)).filter(s => !!s)
  return [...caste, ...staty.filter(s => !CASTE.includes(s.id))].map(s => ({ id: s.id, nazev: s.nazev, jinak: jineNazvy(s.id) }))
}
