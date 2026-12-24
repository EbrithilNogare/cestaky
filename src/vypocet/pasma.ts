import { JEDNO, STEJNE, VICE } from '../data/pasma'
import { bezDiakritiky } from './hledani'
import { slug } from './sazby'
import { CZ, type Cas, type Cesta } from './typy'
import { minuty, naCas } from './useky'

export type Mesto = { zona: string; nazev: string }
const PRAHA = 'Europe/Prague'
const formaty = new Map<string, Intl.DateTimeFormat | null>()
function format(zona: string) {
  if (!formaty.has(zona)) {
    try { formaty.set(zona, new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })) } catch { formaty.set(zona, null) }
  }
  return formaty.get(zona)!
}
/** Minuty na hodinách v pásmu v daném okamžiku (UTC v minutách). */
function naHodinach(utc: number, zona: string): number {
  const p = Object.fromEntries(format(zona)!.formatToParts(utc * 60000).map(x => [x.type, x.value]))
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) / 60000
}
/** Opačný převod. Hodina, která při změně času chybí, se posune, a u opakované se bere první. */
function doUtc(m: number, zona: string): number {
  const kandidati = [m - (naHodinach(m - 1440, zona) - (m - 1440)), m - (naHodinach(m + 1440, zona) - (m + 1440))]
  return kandidati.find(u => naHodinach(u, zona) === m) ?? kandidati[0]
}
/** Při psaní roku má pole postupně 0002, 0020, 0202. Takové datum se ještě nepřevádí, jinak by se přepsalo pod rukama. */
export const jdePrevest = (c: Cas) => minuty(c) !== null && c.d >= '2000'
const preved = (c: Cas, z: string, na: string): Cas => {
  const m = minuty(c)
  if (m === null || !jdePrevest(c)) return c
  const u = doUtc(m, z)
  return { ...c, ...naCas(naHodinach(u, na)) }
}
export const naMistni = (c: Cas, zona: string) => preved(c, PRAHA, zona)
export const naCesky = (c: Cas, zona: string) => preved(c, zona, PRAHA)

/** Posun pásma v okamžiku daném českým časem, například „UTC−5“. Bez času platí poledne, bez data dnešek. */
export function posunUtc(c: Cas, zona = PRAHA): string {
  const den = c.d >= '2000' && minuty({ d: c.d, t: '12:00' }) !== null ? c.d : new Date().toISOString().slice(0, 10)
  const u = doUtc(minuty(jdePrevest(c) ? c : { d: den, t: '12:00' })!, PRAHA), m = naHodinach(u, zona) - u, a = Math.abs(m)
  return `UTC${m < 0 ? '−' : '+'}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`
}

const mapa = new Map<string, Mesto[]>()
for (const s of STEJNE.split(' ')) mapa.set(s, [])
for (const r of JEDNO.trim().split('\n')) { const [zona, ...staty] = r.split(' '); for (const s of staty) mapa.set(s, [{ zona, nazev: '' }]) }
for (const [s, v] of Object.entries(VICE)) mapa.set(s, v.split('|').map(x => { const [zona, nazev] = x.split('='); return { zona, nazev } }))
/** Prázdné pole = čas jako v Česku, null = pásmo neznáme. Pásma, která prohlížeč nezná, vynechá. */
export function mestaStatu(stat: string): Mesto[] | null {
  if (!stat || stat === CZ) return []
  const m = mapa.get(stat) ?? mapa.get(slug(stat))
  if (!m) return null
  const zname = m.filter(x => format(x.zona))
  return m.length && !zname.length ? null : zname
}

type Misto = { klic: string; stat: string; /** Město, podle kterého jde pásmo odhadnout. */ misto?: string; cas: Cas; nastav: (x: Cas) => void }
/** Časy cesty v pořadí a stát, ve kterém je člověk čte na hodinách. Se `skryte` i časy právě nepoužité dopravy, na konci. */
export function casy(c: Cesta, skryte = false): Misto[] {
  const cil = c.zahranicni ? c.cilStat : CZ
  const bod = (k: 'start' | 'cil' | 'zpet' | 'konec', stat: string): Misto => ({ klic: k, stat, misto: k === 'zpet' ? c.zpet.misto || c.cil.misto : c[k].misto, cas: c[k].cas, nastav: x => { c[k].cas = x } })
  const useky = (S: 'Tam' | 'Zpet', letadlo: boolean, cil: string): Misto[] => {
    if (!letadlo) return c[`hranice${S}`].map((h, i, a) => ({ klic: h.id, stat: (S === 'Tam' ? i === 0 : i === a.length - 1) ? CZ : h.stat || cil, cas: h.cas, nastav: x => { h.cas = x } }))
    let odkud = S === 'Tam' ? CZ : cil
    return c[`lety${S}`].flatMap((l, i, a) => {
      const kam = l.stat || cil, r: Misto[] = [{ klic: `${l.id}-odlet`, stat: odkud, misto: S === 'Zpet' && i === 0 ? c.zpet.misto || c.cil.misto : undefined, cas: l.odlet, nastav: x => { l.odlet = x } }, { klic: `${l.id}-prilet`, stat: kam, misto: S === 'Tam' && i === a.length - 1 && kam === cil ? c.cil.misto : undefined, cas: l.prilet, nastav: x => { l.prilet = x } }]
      odkud = kam
      return r
    })
  }
  const trasa = (S: 'Tam' | 'Zpet') => c.zahranicni ? useky(S, c[`doprava${S}`] === 'letadlo', cil) : []
  const nepouzite = (S: 'Tam' | 'Zpet') => [true, false].filter(l => !c.zahranicni || l !== (c[`doprava${S}`] === 'letadlo')).flatMap(l => useky(S, l, c.cilStat))
  return [bod('start', CZ), ...trasa('Tam'), bod('cil', cil),
    ...c.preruseni.flatMap((p): Misto[] => [{ klic: `${p.id}-od`, stat: cil, cas: p.od, nastav: x => { p.od = x } }, { klic: `${p.id}-do`, stat: cil, cas: p.do, nastav: x => { p.do = x } }]),
    bod('zpet', cil), ...trasa('Zpet'), bod('konec', CZ), ...(skryte ? [...nepouzite('Tam'), ...nepouzite('Zpet')] : [])]
}

const podleMista = (mesta: Mesto[] | null, misto = '') => {
  const m = bezDiakritiky(misto)
  return m.length < 3 ? undefined : mesta?.find(x => x.nazev.split(',').some(n => ` ${m.replace(/[^a-z0-9]+/g, ' ')} `.includes(` ${bezDiakritiky(n).replace(/[^a-z0-9]+/g, ' ')} `)))?.zona
}

/** Pásmo jednoho času. `zona` je prázdná, když se čte v českém čase. */
export type Pasmo = { stat: string; mesta: Mesto[] | null; mistni: string; zona: string }
export function pasmaCesty(c: Cesta, skryte = false): Map<string, Pasmo> {
  const r = new Map<string, Pasmo>(), posledni = new Map<string, string>()
  for (const x of casy(c, skryte)) {
    const mesta = mestaStatu(x.stat)
    // Město platí i pro další časy ve stejném státě, dokud ho uživatel nezmění.
    const mistni = mesta?.find(m => m.zona === x.cas.zona)?.zona ?? podleMista(mesta, x.misto) ?? posledni.get(x.stat) ?? mesta?.[0]?.zona ?? ''
    if (mistni) posledni.set(x.stat, mistni)
    r.set(x.klic, { stat: x.stat, mesta, mistni, zona: x.cas.cesky ? '' : mistni })
  }
  return r
}
/** Po změně státu nebo města zůstanou na hodinách stejná čísla, jaká uživatel opsal. Předvyplněné časy si nechají okamžik. `pred` je z `pasmaCesty(c, true)`. */
export function srovnejPasma(pred: Map<string, Pasmo>, c: Cesta): string[] {
  const po = pasmaCesty(c, true), zmenene: string[] = []
  for (const x of casy(c, true)) {
    const drive = pred.get(x.klic), a = drive?.zona, b = po.get(x.klic)!.zona
    if (a === undefined || a === b || x.cas.auto || minuty(x.cas) === null) continue
    // Pásmo jen odvozené z jiného pole vyplněný čas nemění, zůstane mu to dosavadní.
    if (a && b && drive!.stat === po.get(x.klic)!.stat && !x.cas.zona) { x.nastav({ ...x.cas, zona: a }); continue }
    const cisla = a ? naMistni(x.cas, a) : x.cas
    x.nastav(b ? naCesky(cisla, b) : cisla)
    zmenene.push(x.klic)
  }
  return zmenene
}
export const mistniCas = (c: Cesta, klic: string, cas: Cas): Cas => { const p = pasmaCesty(c).get(klic); return p?.mistni ? naMistni(cas, p.mistni) : cas }
