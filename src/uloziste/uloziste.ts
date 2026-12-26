import kurzy2025 from '../data/kurzy2025-konec.txt?raw'
import kurzy2026 from '../data/kurzy2026.txt?raw'
import { ctiRocni, type Listky } from '../vypocet/meny'
import { novaCesta, noveId, VYCHOZI_NASTAVENI } from '../vypocet/nova'
import { VYCHOZI_SAZBY, zkontrolujSazby, type Sazby } from '../vypocet/sazby'
import { slouci } from '../vypocet/vyhlaska'
import { STAVY, type Cesta, type FiremniPravidla, type Nastaveni, type Vydaj } from '../vypocet/typy'

const KLIC = 'cestaky'
const VERZE = 1
export type Stav = {
  verze: number
  cesty: Cesta[]
  nastaveni: Nastaveni
  /** Kurzy vložené uživatelem. Rok 2026 je přibalený. */
  listky: Listky
  /** Nahraný soubor sazeb, jinak platí přibalený. */
  sazby: Sazby | null
  zaloha: string
}
/** Na Nový rok 2026 platí ještě poslední kurz roku 2025. */
export const PRIBALENE = { ...ctiRocni(kurzy2025), ...ctiRocni(kurzy2026) }
export const vsechnyListky = (s: Stav): Listky => ({ ...PRIBALENE, ...s.listky })
const slouceno = new WeakMap<Sazby, Sazby>()
/** Nahrané sazby doplněné o období, která přinesla novější verze aplikace. */
export function platneSazby(s: Stav): Sazby {
  if (!s.sazby) return VYCHOZI_SAZBY
  let r = slouceno.get(s.sazby)
  if (!r) { try { r = slouci(s.sazby, VYCHOZI_SAZBY) } catch { r = s.sazby } slouceno.set(s.sazby, r) }
  return r
}
export const prazdnyStav = (): Stav => ({ verze: VERZE, cesty: [], nastaveni: structuredClone(VYCHOZI_NASTAVENI), listky: {}, sazby: null, zaloha: '' })

export const novaFirma = (): FiremniPravidla => ({ id: noveId(), od: '', do: '', stravne: ['', '', ''], kraceni: ['', '', ''], procentoZahr: '', km: '' })

const objekt = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x)
/** Převezme jen hodnoty se správným typem, zbytek doplní ze vzoru. */
function podleVzoru<T>(vzor: T, x: unknown): T {
  if (!objekt(vzor)) return (typeof x === typeof vzor && !Array.isArray(x) ? x : vzor) as T
  const r: Record<string, any> = {}
  for (const [k, v] of Object.entries(vzor)) r[k] = Array.isArray(v) ? v : podleVzoru(v, objekt(x) ? x[k] : undefined)
  if ('d' in vzor && 't' in vzor && objekt(x)) {
    for (const k of ['auto', 'cesky', 'podleTam']) if (x[k] === true) r[k] = true
    if (typeof x.zona === 'string') r.zona = x.zona
  }
  return r as T
}
const pole = <T,>(x: unknown, vzor: T): T[] => Array.isArray(x) ? x.filter(objekt).map(y => podleVzoru(vzor, y)) : []

/** Přenese značku údaje, který doplnila aplikace. */
function priznak<K extends string>(r: { [k in K]?: boolean }[], x: unknown, k: K) {
  if (Array.isArray(x)) x.filter(objekt).forEach((y, i) => { if (y[k] === true) r[i][k] = true })
}
const PRISLO = /^([A-Z]{3} -?\d+\.\d\d(;(?!$)|$))*$/

function ctiCestu(x: Record<string, any>): Cesta {
  const v = novaCesta(VYCHOZI_NASTAVENI)
  const r = podleVzoru(v, x)
  const cas = { d: '', t: '' }
  const hranice = { id: '', stat: '', cas, odhad: false }, let_ = { id: '', stat: '', odlet: cas, prilet: cas }
  r.hraniceTam = pole(x.hraniceTam, hranice); r.hraniceZpet = pole(x.hraniceZpet, hranice)
  r.letyTam = pole(x.letyTam, let_); r.letyZpet = pole(x.letyZpet, let_)
  if (!r.hraniceTam.length) r.hraniceTam = v.hraniceTam
  if (r.hraniceZpet.at(-1)?.stat !== 'cz') r.hraniceZpet = v.hraniceZpet
  if (!r.letyTam.length) r.letyTam = v.letyTam
  if (r.letyZpet.at(-1)?.stat !== 'cz') r.letyZpet = v.letyZpet
  r.preruseni = pole(x.preruseni, { id: '', od: cas, do: cas, duvod: '' })
  r.vydaje = pole(x.vydaje, { id: '', druh: 'vedlejsi' as const, popis: '', datum: '', castka: '', mena: 'CZK', zaPreruseni: '', noci: '', oblast: '' as const, souhlas: false, souhlasil: '' }).map(v => ({ ...v, oblast: ['cz', 'evropa', 'svet'].includes(v.oblast) ? v.oblast : '' }) as Vydaj)
  priznak(r.vydaje, x.vydaje, 'nociAuto')
  r.auto.jizdy = pole(x.auto?.jizdy, { id: '', datum: '', popis: '', km: '', kmZahr: '' })
  priznak(r.auto.jizdy, x.auto?.jizdy, 'kmAuto')
  if (!Object.hasOwn(STAVY, r.stav)) r.stav = 'nova'
  // U starších cest a cest z odkazu nejde poznat, co kdo vybral, proto se na nic nesahá.
  if (typeof x.zpetRucne !== 'boolean') r.zpetRucne = true
  if (!PRISLO.test(r.prislo)) r.prislo = ''
  const mapa = (y: unknown, ok: (z: any) => boolean) => objekt(y) ? Object.fromEntries(Object.entries(y).filter(([, z]) => ok(z))) : {}
  r.jidla = mapa(x.jidla, objekt)
  r.kapesne.staty = mapa(x.kapesne?.staty, z => typeof z === 'string')
  r.statDne = mapa(x.statDne, z => typeof z === 'string')
  r.kurzy = mapa(x.kurzy, z => objekt(z) && typeof z.kurz === 'string' && typeof z.mnozstvi === 'string' && typeof z.datum === 'string')
  return r
}
/** Přečte uložená data nebo zálohu. Neznámý formát vrací null. */
export function precti(text: string): Stav | null {
  let x: any
  try { x = JSON.parse(text) } catch { return null }
  if (!objekt(x) || !Array.isArray(x.cesty) || !(x.verze <= VERZE)) return null
  const s = prazdnyStav()
  s.cesty = x.cesty.filter((c: unknown) => objekt(c) && typeof c.id === 'string').map(ctiCestu)
  s.nastaveni = podleVzoru(VYCHOZI_NASTAVENI, x.nastaveni)
  s.nastaveni.firma = (Array.isArray(x.nastaveni?.firma) ? x.nastaveni.firma : []).filter(objekt).map((f: any) => {
    const r = podleVzoru(novaFirma(), f)
    for (const k of ['stravne', 'kraceni'] as const) if (Array.isArray(f[k]) && f[k].length === 3) r[k] = f[k].map(String) as [string, string, string]
    return r
  })
  if (objekt(x.listky)) s.listky = x.listky
  if (x.sazby && !zkontrolujSazby(x.sazby)) s.sazby = x.sazby
  if (typeof x.zaloha === 'string') s.zaloha = x.zaloha
  return s
}
export function nacti(): { stav: Stav; poskozeno: boolean } {
  try {
    const t = localStorage.getItem(KLIC)
    if (!t) return { stav: prazdnyStav(), poskozeno: false }
    const s = precti(t)
    if (s) return { stav: s, poskozeno: false }
    // Nečitelná data se nepřepíšou, odloží se stranou.
    localStorage.setItem(`${KLIC}-poskozeno-${Date.now()}`, t)
    return { stav: prazdnyStav(), poskozeno: true }
  } catch { return { stav: prazdnyStav(), poskozeno: false } }
}
export function uloz(s: Stav): boolean {
  try { localStorage.setItem(KLIC, JSON.stringify(s)); return true } catch { return false }
}
/** Požádá prohlížeč, aby data sám nemazal. Null znamená, že to neumí. */
export async function trvale(): Promise<boolean | null> {
  try {
    const u = navigator.storage
    if (!u?.persist) return null
    return await u.persisted() || await u.persist()
  } catch { return null }
}
export function sleduj(f: (s: Stav) => void) {
  const h = (e: StorageEvent) => { if (e.key === KLIC && e.newValue) { const s = precti(e.newValue); if (s) f(s) } }
  addEventListener('storage', h)
  return () => removeEventListener('storage', h)
}
export const stahni = (nazev: string, data: unknown) => stahniSoubor(nazev, JSON.stringify(data, null, 1), 'application/json')
export function stahniSoubor(nazev: string, data: BlobPart, type: string) {
  const u = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = u; a.download = nazev; a.click()
  setTimeout(() => URL.revokeObjectURL(u), 10000)
}
