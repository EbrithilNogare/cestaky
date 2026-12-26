/** Hrubá kontrola, jestli se zadaná cesta dá za zadaný čas stihnout. Bez internetu, ze vzdušné vzdálenosti. */
import { CESKO, LETISTE_CR, STATY } from '../data/mista'
import { bezDiakritiky } from './hledani'
import { slug } from './sazby'
import { minuty } from './useky'
import { naCislo } from './zlomek'
import { CZ, type Cas, type Cesta } from './typy'

export type Bod = { sirka: number; delka: number; jmena: string[] }
const slova = (s: string) => ` ${bezDiakritiky(s).replace(/[^a-z0-9]+/g, ' ').trim()} `

/** „50.08,14.43:Praha|Prague 49.20,16.61:Brno“. Jméno může mít mezery, nový bod začíná číslem. */
function body(text: string): Bod[] {
  return text.trim().split(/\s+(?=-?\d+\.\d+,)/).map(x => {
    const [souradnice, jmena] = x.trim().split(':'), [sirka, delka] = souradnice.split(',').map(Number)
    return { sirka, delka, jmena: jmena ? jmena.split('|').map(slova) : [] }
  })
}
const ceska = body(CESKO), letiste = body(LETISTE_CR)
const staty = new Map(STATY.trim().split('\n').filter(Boolean).map(r => { const i = r.indexOf(' '); return [r.slice(0, i), body(r.slice(i + 1))] }))
export const znamyStat = (stat: string) => staty.has(stat)

/** Město podle vyplněného místa, jinak všechny body státu. V Česku neznámé místo nejde odhadnout. */
export function kde(stat: string, misto = ''): Bod[] {
  const m = slova(misto), vse = stat === CZ ? ceska : staty.get(stat) ?? staty.get(slug(stat)) ?? []
  // Delší jméno vyhrává: „Kolín nad Rýnem“ před kratším.
  const nalez = vse.flatMap(b => b.jmena.filter(j => m.includes(j)).map(j => ({ b, d: j.length }))).sort((a, b) => b.d - a.d)[0]
  return nalez ? [nalez.b] : stat === CZ ? [] : vse
}

/** Nejkratší vzdušná vzdálenost v km mezi dvěma skupinami bodů. */
export function vzdalenost(a: Bod[], b: Bod[]): number | null {
  const r = Math.PI / 180
  let min: number | null = null
  for (const x of a) for (const y of b) {
    const h = Math.sin((y.sirka - x.sirka) * r / 2) ** 2 + Math.cos(x.sirka * r) * Math.cos(y.sirka * r) * Math.sin((y.delka - x.delka) * r / 2) ** 2
    const km = 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
    if (min === null || km < min) min = km
  }
  return min
}

/** Po silnici a kolejích je to zhruba o čtvrtinu dál než vzdušnou čarou. */
const OKLIKA = 1.25, KMH_ZEME = 110, KMH_LET = 800, MINUT_NAVIC_LET = 30
const nejrychleji = (km: number, letadlo: boolean) => letadlo ? km / KMH_LET * 60 + MINUT_NAVIC_LET : km / KMH_ZEME * 60

const trvani = (m: number) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`
/** Doba v minutách. Null, když čas chybí, jen ho předvyplnila aplikace, nebo je záporná (to už hlásí chyba). */
function doba(od: Cas, kam: Cas): number | null {
  const a = minuty(od), b = minuty(kam)
  return a === null || b === null || od.auto || kam.auto || b < a ? null : b - a
}
const zhruba = (x: number, na: number) => Math.round(x / na) * na

/** Cesty kratší než polovina nejrychlejšího možného času. */
export function podezreleRychle(c: Cesta): { pole: string; text: string }[] {
  const r: { pole: string; text: string }[] = []
  const zkontroluj = (pole: string, co: string, t: number | null, a: Bod[], b: Bod[], letadlo: boolean) => {
    const vzdusna = vzdalenost(a, b)
    if (t === null || vzdusna === null) return
    const km = letadlo ? vzdusna : vzdusna * OKLIKA, min = nejrychleji(km, letadlo)
    // Pár kilometrů po městě nemá smysl hlídat.
    if (km < 20 || t >= min / 2) return
    r.push({ pole, text: `${co} trvá jen ${trvani(t)}, ale na zhruba ${zhruba(km, 10)} km je potřeba aspoň ${trvani(zhruba(min, 5))}. Zkontrolujte časy a místa.` })
  }
  const cil = c.zahranicni ? c.cilStat : CZ
  for (const smer of ['tam', 'zpet'] as const) {
    const tam = smer === 'tam', S = tam ? 'Tam' : 'Zpet', nazev = tam ? 'Cesta tam' : 'Cesta zpět', letadlo = c[`doprava${S}`] === 'letadlo'
    if (letadlo && c.zahranicni) {
      let odkud = tam ? CZ : cil
      c[`lety${S}`].forEach((l, i, a) => {
        const kam = l.stat || cil
        const misto = (stat: string, mesto: string) => stat === CZ ? letiste : kde(stat, mesto)
        zkontroluj(`let-${l.id}`, 'Let', doba(l.odlet, l.prilet),
          misto(odkud, !tam && i === 0 ? c.zpet.misto || c.cil.misto : ''), misto(kam, tam && i === a.length - 1 ? c.cil.misto : ''), true)
        odkud = kam
      })
    } else {
      const [od, kam] = tam ? [c.start, c.cil] : [c.zpet, c.konec]
      zkontroluj(tam ? 'cil' : 'konec', nazev, doba(od.cas, kam.cas),
        tam ? kde(CZ, c.start.misto) : kde(cil, c.zpet.misto || c.cil.misto), tam ? kde(cil, c.cil.misto) : kde(CZ, c.konec.misto || c.start.misto), letadlo)
    }
  }
  const kilometry = autoRychle(c)
  return kilometry ? [...r, kilometry] : r
}

/** Kilometry vlastním autem proti době na cestě. Funguje i pro místa, která aplikace nezná. */
function autoRychle(c: Cesta): { pole: string; text: string } | null {
  if (!c.auto.pouzito || c.auto.rezim !== 'zadost') return null
  const tam = doba(c.start.cas, c.cil.cas), zpet = doba(c.zpet.cas, c.konec.cas)
  if (tam === null || zpet === null) return null
  // Jízdy mezi dny cesty tam a zpět jsou popojíždění v místě, to se do doby na cestě nepočítá.
  const naCeste = (d: string) => d <= c.cil.cas.d || d >= c.zpet.cas.d
  const jizdy = c.auto.jizdy.filter(j => naCeste(j.datum))
  const km = jizdy.reduce((s, j) => s + [j.km, c.zahranicni ? j.kmZahr : ''].reduce((x, v) => { const z = naCislo(v || '0'); return x + (z ? Number(z.text(3)) : 0) }, 0), 0)
  const min = nejrychleji(km, false), t = tam + zpet
  if (km < 20 || t >= min / 2) return null
  return { pole: `jizda-${jizdy[0].id}`, text: `Na ${zhruba(km, 1)} km autem je potřeba aspoň ${trvani(zhruba(min, 5))}, ale cesta tam a zpět trvá dohromady jen ${trvani(t)}. Zkontrolujte časy a kilometry.` }
}
