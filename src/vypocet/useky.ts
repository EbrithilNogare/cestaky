import { CZ, type Cas, type Cesta, type Nastaveni } from './typy'
import { dalsiDen } from './sazby'

/** Minuty od 1. 1. 1970 podle hodin na zdi. Přesný tvar, jinak null. */
export function minuty(c: Cas): number | null {
  if (!/^\d{4}-\d\d-\d\d$/.test(c.d) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(c.t)) return null
  const v = Date.parse(`${c.d}T${c.t}:00Z`)
  return Number.isNaN(v) ? null : v / 60000
}
export const naCas = (m: number): Cas => {
  const s = new Date(m * 60000).toISOString()
  return { d: s.slice(0, 10), t: s.slice(11, 16) }
}
export const hodinOdhadu = (n: Nastaveni) => {
  const h = Number(n.odhadHodin.replace(',', '.'))
  return Number.isFinite(h) && h >= 0 && h <= 24 ? h : 2
}

/** Čas přechodu; nepotvrzený odhad se dopočítává z odjezdu nebo příjezdu. */
export function casHranice(c: Cesta, smer: 'tam' | 'zpet', i: number, n: Nastaveni): Cas {
  const h = (smer === 'tam' ? c.hraniceTam : c.hraniceZpet)[i]
  if (!h.odhad) return h.cas
  const m = minuty(smer === 'tam' ? c.start.cas : c.konec.cas)
  return m === null ? { d: '', t: '' } : naCas(m + (smer === 'tam' ? 60 : -60) * hodinOdhadu(n))
}

export type Prechod = { m: number; stat: string; pole: string }
/** Okamžiky, od kterých se počítá jiný stát. */
export function prechody(c: Cesta, n: Nastaveni): Prechod[] {
  if (!c.zahranicni) return []
  const r: Prechod[] = []
  const pridej = (cas: Cas, stat: string, pole: string) => {
    const m = minuty(cas)
    if (m !== null) r.push({ m, stat, pole })
  }
  for (const smer of ['tam', 'zpet'] as const) {
    const Smer = smer === 'tam' ? 'Tam' : 'Zpet'
    if (c[`doprava${Smer}`] === 'letadlo')
      // Let patří státu přistání, poslední let do ČR státu odletu.
      for (const l of c[`lety${Smer}`]) pridej(l.stat === CZ ? l.prilet : l.odlet, l.stat || c.cilStat, `let-${l.id}`)
    else
      c[`hranice${Smer}`].forEach((h, i) => pridej(casHranice(c, smer, i, n), h.stat || c.cilStat, `hranice-${h.id}`))
  }
  return r
}

export type Den = { datum: string; cr: number; staty: Record<string, number>; za: number; cesta: number }
/** Rozdělí cestu na kalendářní dny a státy, bez přerušení. */
export function dny(c: Cesta, n: Nastaveni): Den[] {
  const od = minuty(c.start.cas), konec = minuty(c.konec.cas)
  if (od === null || konec === null || konec <= od || konec - od > 800 * 1440) return []
  let useky = [{ m: od, stat: CZ }, ...prechody(c, n)].map((p, i, a) => ({ od: p.m, do: a[i + 1]?.m ?? konec, stat: p.stat }))
  for (const p of c.preruseni) {
    const a = minuty(p.od), b = minuty(p.do)
    if (a === null || b === null || b <= a) continue
    useky = useky.flatMap(u => u.do <= a || u.od >= b ? [u] : [{ ...u, do: a }, { ...u, od: b }]).filter(u => u.do > u.od)
  }
  const r: Den[] = []
  for (let d = c.start.cas.d; ; d = dalsiDen(d)) {
    const a = Date.parse(d + 'T00:00:00Z') / 60000
    if (a >= konec) break
    const den: Den = { datum: d, cr: 0, staty: {}, za: 0, cesta: Math.min(konec, a + 1440) - Math.max(od, a) }
    for (const u of useky) {
      const x = Math.min(u.do, a + 1440) - Math.max(u.od, a)
      if (x <= 0) continue
      if (u.stat === CZ) den.cr += x
      else { den.staty[u.stat] = (den.staty[u.stat] ?? 0) + x; den.za += x }
    }
    r.push(den)
  }
  return r
}
