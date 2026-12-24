import { JEDNA, NULA, Zlomek, naCislo, procent, zl } from './zlomek'
import { sazbaKeDni, sazbaStatu, type Sazby } from './sazby'
import type { Den } from './useky'
import { dny } from './useky'
import type { Cast, Cesta, FiremniPravidla, Jidla, Nastaveni } from './typy'

const H = 60
const KRACENI = [70, 35, 25]
const PODIL = [Zlomek.z(1n, 3n), Zlomek.z(2n, 3n), JEDNA]

export type Pasmo = 0 | 1 | 2
export const pasmoCR = (m: number): Pasmo | null => m < 5 * H ? null : m <= 12 * H ? 0 : m <= 18 * H ? 1 : 2
/** § 170 odst. 3: při nároku na tuzemské stravné náleží třetina až nad 5 hodin. */
export const pasmoZahr = (za: number, cr: number): Pasmo | null =>
  za > 18 * H ? 2 : za > 12 * H ? 1 : cr >= 5 * H ? (za > 5 * H ? 0 : null) : za >= H ? 0 : null

export type Castka = { pasmo: Pasmo; sazba: Zlomek; zaklad: Zlomek; jidel: number; kraceni: Zlomek; castka: Zlomek; predpis: string; od: string; do: string; firemni: boolean }
export type VysledekDne = {
  den: Den
  tuz: Castka | null
  /** Doba posouzená jako tuzemská, včetně doby mimo ČR bez nároku. */
  crCelkem: number
  zahr: (Castka & { stat: string; mena: string; neuvedene: boolean; kapesne: Zlomek; kapesneProcent: string }) | null
  /** Stát podle zákona a státy se stejnou nejdelší dobou. */
  statZakon: string | null
  shoda: string[]
  volbaStatu: boolean
  slouceno: boolean
}

export const firma = (n: Nastaveni, d: string): FiremniPravidla | undefined => n.firma.find(f => f.od <= d && d <= f.do)

export function procentoKapesneho(c: Cesta, stat: string): string {
  if (!c.zahranicni || !c.kapesne.schvaleno) return '0'
  const p = (c.kapesne.staty[stat] || c.kapesne.procento).trim()
  return p === '0' || platneKapesne(p) ? p : '0'
}
/** Víc než 0 a nejvýš 40 % (§ 180). */
export function platneKapesne(p: string): boolean {
  const z = naCislo(p)
  return !!z && !z.zaporne && !z.nula && z.porovnej(zl(40)) <= 0
}
function kraceni(n: Nastaveni, d: string, p: Pasmo): Zlomek {
  const v = n.sfera === 'soukroma' ? firma(n, d)?.kraceni[p] : ''
  return procent(v || KRACENI[p])
}
function snizit(zaklad: Zlomek, jidel: number, k: Zlomek): Zlomek {
  const r = zaklad.krat(JEDNA.minus(k.krat(zl(jidel))))
  return r.zaporne ? NULA : r
}

export function tuzemske(s: Sazby, n: Nastaveni, datum: string, minut: number, jidel: number): Castka | null {
  const p = pasmoCR(minut)
  if (p === null) return null
  const o = sazbaKeDni(s, 'tuzemske_stravne_kc', datum)
  const vlastni = firma(n, datum)?.stravne[p]
  const sazba = zl(vlastni || o.minimum[(['5az12', 'nad12az18', 'nad18'] as const)[p]])
  const k = kraceni(n, datum, p)
  return { pasmo: p, sazba, zaklad: sazba, jidel, kraceni: k, castka: snizit(sazba, jidel, k), predpis: o.predpis, od: o.od, do: o.do, firemni: !!vlastni }
}

export function pocetJidel(j: Jidla | undefined, den: Den): Record<Cast, number> {
  const r = { cz: 0, za: 0 }
  for (const x of ['s', 'o', 'v'] as const) {
    if (!j?.[x]) continue
    r[den.za === 0 ? 'cz' : den.cr === 0 ? 'za' : j[`${x}Kde`] ?? 'za']++
  }
  return r
}

function vyberStat(den: Den, c: Cesta, n: Nastaveni) {
  const max = Math.max(...Object.values(den.staty))
  const shoda = Object.keys(den.staty).filter(x => den.staty[x] === max)
  const rucne = c.statDne[den.datum]
  const zakon = shoda.length === 1 ? shoda[0] : shoda.includes(rucne) ? rucne : shoda.includes(c.cilStat) ? c.cilStat : shoda[0]
  const tranzit = n.tranzitCil && Object.keys(den.staty).some(x => x !== c.cilStat)
  const stat = tranzit ? (rucne && rucne in den.staty ? rucne : c.cilStat) : zakon
  return { zakon, stat, shoda, volba: tranzit || shoda.length > 1 }
}

export function stravneDne(den: Den, c: Cesta, n: Nastaveni, s: Sazby): VysledekDne {
  const jidla = pocetJidel(c.jidla[den.datum], den)
  const p = pasmoZahr(den.za, den.cr)
  const v = den.za > 0 ? vyberStat(den, c, n) : null
  let zahr: VysledekDne['zahr'] = null
  let cr = den.cr
  if (p === null) { cr += den.za; jidla.cz += jidla.za }
  else {
    const o = sazbaStatu(s, v!.stat, den.datum)
    const f = firma(n, den.datum)
    const snizeni = n.sfera === 'soukroma' && f?.procentoZahr ? f.procentoZahr : ''
    // Zákon chce celé jednotky a nejméně 75 %, proto nahoru.
    const sazba = snizeni ? zl(o.sazba).krat(procent(snizeni)).nahoru() : zl(o.sazba)
    const zaklad = sazba.krat(PODIL[p])
    const k = kraceni(n, den.datum, p)
    const kp = procentoKapesneho(c, v!.stat)
    zahr = {
      pasmo: p, sazba, zaklad, jidel: jidla.za, kraceni: k, castka: snizit(zaklad, jidla.za, k), predpis: o.predpis, od: o.od, do: o.do,
      firemni: !!snizeni, stat: v!.stat, mena: o.mena, neuvedene: o.neuvedene, // § 180: základem je stravné podle doby v zahraničí, před krácením za jídla.
      kapesne: zaklad.krat(procent(kp)), kapesneProcent: kp,
    }
  }
  return {
    den, crCelkem: cr, zahr, tuz: tuzemske(s, n, den.datum, cr, jidla.cz),
    statZakon: v?.zakon ?? null, shoda: v?.shoda ?? [], volbaStatu: !!v?.volba && p !== null, slouceno: false,
  }
}

export function stravne(c: Cesta, n: Nastaveni, s: Sazby): VysledekDne[] {
  const d = dny(c, n)
  const r = d.map(x => stravneDne(x, c, n, s))
  if (c.zahranicni || d.length !== 2) return r
  // § 163 odst. 4: dva kalendářní dny dohromady, je-li to výhodnější.
  const jidel = d.reduce((a, x) => a + pocetJidel(c.jidla[x.datum], x).cz, 0)
  const spolu = tuzemske(s, n, d[0].datum, d[0].cr + d[1].cr, jidel)
  const zvlast = r.reduce((a, x) => a.plus(x.tuz?.castka ?? NULA), NULA)
  if (!spolu || spolu.castka.porovnej(zvlast) <= 0) return r
  return [{ ...r[0], tuz: spolu, crCelkem: d[0].cr + d[1].cr, slouceno: true }, { ...r[1], tuz: null, slouceno: true }]
}
