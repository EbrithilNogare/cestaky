import { novaCesta, VYCHOZI_NASTAVENI } from '../vypocet/nova'
import type { Vysledek } from '../vypocet/cesta'
import type { Cesta } from '../vypocet/typy'
import { precti } from './uloziste'

/** Cesta je v adrese až za křížkem, tuhle část prohlížeč serveru neposílá. */
const ZNACKA = '#cesta='
/** Delší odkazy některé poštovní programy zkracují. */
export const DLOUHY_ODKAZ = 2000
const NEJVIC = 1_000_000
type Obj = Record<string, any>
const objekt = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x)

/** Vynechá prázdné hodnoty, které si čtení samo doplní. */
function bezPrazdnych(x: Obj): Obj {
  return Object.fromEntries(Object.entries(x).flatMap(([k, v]) => {
    if (objekt(v)) return [[k, bezPrazdnych(v)]]
    return v === false || (v === '' && k !== 'mena' && k !== 'druh') ? [] : [[k, v]]
  }))
}
/** Jen to, co se liší od nové cesty. */
function rozdil(vzor: Obj, x: Obj): Obj {
  const r: Obj = {}
  for (const [k, v] of Object.entries(vzor)) {
    if (Array.isArray(v)) { if (x[k].length) r[k] = x[k].map(bezPrazdnych) }
    else if (objekt(v)) { const d = Object.keys(v).length ? rozdil(v, x[k]) : x[k]; if (Object.keys(d).length) r[k] = d }
    else if (x[k] !== v) r[k] = x[k]
  }
  if ('d' in vzor && 't' in vzor) for (const k of ['auto', 'cesky', 'zona']) if (x[k]) r[k] = x[k]
  return r
}
const RADKY = ['hraniceTam', 'hraniceZpet', 'letyTam', 'letyZpet', 'preruseni', 'vydaje'] as const
/** Stejná cesta dá vždy stejný text, i když mají řádky jiná označení. */
export function zkratka(c: Cesta): string {
  const x = structuredClone(c)
  let n = 0
  for (const k of RADKY) for (const r of x[k]) r.id = String(++n)
  for (const r of x.auto.jizdy) r.id = String(++n)
  const { upraveno: _, stav: _s, prislo: _p, zpetRucne: _z, ...r } = rozdil(novaCesta(VYCHOZI_NASTAVENI), x)
  return JSON.stringify(r)
}

async function preved(data: Uint8Array<ArrayBuffer>, t: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> {
  const casti: Uint8Array<ArrayBuffer>[] = []
  let delka = 0
  const ctecka = new Blob([data]).stream().pipeThrough(t as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>).getReader()
  for (;;) {
    const { done, value } = await ctecka.read()
    if (done) break
    if ((delka += value.length) > NEJVIC) { await ctecka.cancel(); throw new Error('Příliš velká data') }
    casti.push(value)
  }
  return new Uint8Array(await new Blob(casti).arrayBuffer())
}
/** Odkaz vede tam, kde aplikace právě běží. Soubor na disku by jinde nešel otevřít, proto null. */
export const zaklad = (l: { protocol: string; origin: string; pathname: string }) => /^https?:$/.test(l.protocol) ? l.origin + l.pathname : null

/** Výplata po měnách, aby ji příjemce mohl porovnat. Bez úplného výsledku je prázdná. */
export const castkyText = (v: Pick<Vysledek, 'vyplata'>) => v.vyplata.every(x => x.castka) ? v.vyplata.map(x => `${x.mena} ${x.castka!.text(2)}`).join(';') : ''

export async function vytvorOdkaz(c: Cesta, adresa: string, prislo = ''): Promise<string> {
  const b = await preved(new TextEncoder().encode(prislo ? JSON.stringify({ ...JSON.parse(zkratka(c)), prislo }) : zkratka(c)), new CompressionStream('deflate'))
  return adresa + ZNACKA + btoa(Array.from(b, x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export const jeOdkaz = (hash: string) => hash.startsWith(ZNACKA)
/** Neúplný nebo poškozený odkaz vrací null. */
export async function prectiOdkaz(hash: string): Promise<Cesta | null> {
  if (!jeOdkaz(hash)) return null
  try {
    const s = atob(hash.slice(ZNACKA.length).replace(/-/g, '+').replace(/_/g, '/'))
    const x = JSON.parse(new TextDecoder().decode(await preved(Uint8Array.from(s, z => z.charCodeAt(0)), new DecompressionStream('deflate'))))
    return precti(JSON.stringify({ verze: 1, cesty: [x] }))?.cesty[0] ?? null
  } catch { return null }
}
