import { NULA, naCislo, zl, type Zlomek } from './zlomek'
import type { Kurz } from './meny'
import type { Cesta, Nastaveni, Oblast, Vydaj } from './typy'

/** Státy a území, pro která se předvyplní evropský limit. Uživatel může oblast změnit. */
const EVROPA = new Set(`albanie andorra belgie belorusko bosna-a-hercegovina bulharsko cerna-hora dansko estonsko finsko francie chorvatsko irsko island italie kosovo kypr
lichtenstejnsko litva lotyssko lucembursko madarsko malta moldavsko monako nemecko nizozemsko norsko polsko portugalsko rakousko rumunsko rusko recko san-marino severni-makedonie
slovensko slovinsko srbsko spanelsko svedsko svycarsko ukrajina vatikan velka-britanie alandy faerske-ostrovy gibraltar guernsey jersey ostrov-man`.split(/\s+/))
export const OBLASTI: Record<Oblast, string> = { cz: 'Česko', evropa: 'Evropa', svet: 'Zbytek světa' }

export const oblast = (v: Vydaj, c: Cesta): Oblast => v.oblast || (!c.zahranicni ? 'cz' : EVROPA.has(c.cilStat) ? 'evropa' : 'svet')
export const menaLimitu = (o: Oblast) => o === 'cz' ? 'CZK' : 'EUR'

export type Limit = {
  doklad: Zlomek; preruseni: Zlomek; noci: string; oblast: Oblast; sazba: Zlomek; sazbaMena: string
  /** Limit v měně dokladu. Null, když chybí kurz. */
  limit: Zlomek | null; /** O kolik doklad převyšuje limit. */ prekroceni: Zlomek; /** Kdo vyšší cenu schválil. */ souhlasil: string; neproplaceno: Zlomek; mena: string
  kurzLimitu: Kurz | null; kurzDokladu: Kurz | null
}
/** Limit za noc × počet nocí, přes koruny převedený do měny dokladu. */
export function limitUbytovani(v: Vydaj, preruseni: Zlomek, c: Cesta, n: Nastaveni, kurz: (m: string) => Kurz | null): Limit {
  const o = oblast(v, c), sazbaMena = menaLimitu(o), sazba = zl(n.limity[o]), doklad = naCislo(v.castka)!
  const a = kurz(sazbaMena), b = kurz(v.mena)
  const celkem = sazba.krat(zl(v.noci))
  const limit = v.mena === sazbaMena ? celkem : a && b && celkem.krat(a.zaJednotku).deleno(b.zaJednotku)
  const uznane = doklad.minus(preruseni)
  const prekroceni = limit && uznane.porovnej(limit) > 0 ? uznane.minus(limit) : NULA
  const souhlasil = v.souhlas ? v.souhlasil.trim() : ''
  return {
    doklad, preruseni, noci: v.noci.trim(), oblast: o, sazba, sazbaMena, limit, mena: v.mena, kurzLimitu: a, kurzDokladu: b,
    prekroceni, souhlasil, neproplaceno: souhlasil ? NULA : prekroceni,
  }
}
