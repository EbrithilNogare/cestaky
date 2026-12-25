import { NULA, Zlomek, naCislo, soucet, zl } from './zlomek'
import { ChybaVypoctu, sazbaKeDni, type Sazby } from './sazby'
import { firma } from './stravne'
import type { Limit } from './ubytovani'
import type { Cesta, Nastaveni } from './typy'

export type Polozka = { popis: string; detail: string; castka: Zlomek; mena: string; skupina: 'stravne' | 'kapesne' | 'jizdne' | 'ubytovani' | 'mhd' | 'vedlejsi' | 'auto'; datum?: string; limit?: Limit; auto?: { druh: 'km' | 'palivo'; mnozstvi: Zlomek; jednotka: string } }

/** Ceny z dokladů oddělené středníkem, mezerou nebo novým řádkem. */
export function cenyDokladu(t: string): Zlomek[] | null {
  const a = t.split(/[;\s]+/).filter(Boolean).map(naCislo)
  return a.every(x => x && !x.zaporne && !x.nula) ? (a as Zlomek[]) : null
}
const prumer = (a: Zlomek[]) => soucet(a).deleno(zl(a.length))
const cz = (z: Zlomek, m = 2) => z.text(m).replace('.', ',')

export function nahradaAuta(c: Cesta, n: Nastaveni, s: Sazby): Polozka[] {
  const a = c.auto
  if (!a.pouzito) return []
  if (a.rezim === 'souhlas') {
    const j = naCislo(a.jizdne)
    return j && !j.nula ? [{ popis: 'Vlastní auto se souhlasem: cena jízdného', detail: 'Podle určeného hromadného prostředku, § 157 odst. 2', castka: j, mena: 'CZK', skupina: 'auto' }] : []
  }
  const r: Polozka[] = []
  const spotreba = (naCislo(a.spotreba) ?? NULA).deleno(zl(100))
  const jednotka = a.palivo === 'elektrina_kwh' ? 'kWh' : 'l'
  const crDoklady = cenyDokladu(a.dokladyCR) ?? [], zaDoklady = cenyDokladu(a.dokladyZahr) ?? []
  for (const j of a.jizdy) {
    const km = naCislo(j.km || '0') ?? NULA, kmZahr = c.zahranicni ? naCislo(j.kmZahr || '0') ?? NULA : NULA
    const vse = km.plus(kmZahr)
    if (vse.nula || !j.datum) continue
    const o = sazbaKeDni(s, 'nahrada_km_kc', j.datum)
    const vlastni = n.sfera === 'soukroma' && a.vozidlo !== 'jednostopa' ? firma(n, j.datum)?.km : ''
    let sazba = zl(a.vozidlo === 'jednostopa' ? o.jednostopa_a_trikolky : vlastni || o.osobni)
    if (a.vozidlo === 'nakladni') sazba = sazba.krat(zl(2))
    if (a.prives) sazba = sazba.krat(zl('1.15'))
    const popis = j.popis || 'Jízda'
    r.push({ popis: `${popis}: náhrada za km`, detail: `${cz(vse, 0)} km × ${cz(sazba, a.prives ? 3 : 2)} Kč (${vlastni ? 'firemní sazba' : o.predpis})`, castka: vse.krat(sazba), mena: 'CZK', skupina: 'auto', datum: j.datum, auto: { druh: 'km', mnozstvi: vse, jednotka: 'km' } })
    const palivo = (kolik: Zlomek, doklady: Zlomek[], mena: string, kde: string) => {
      if (kolik.nula || spotreba.nula) return
      let cena: Zlomek, zdroj: string
      if (doklady.length) { cena = prumer(doklady); zdroj = doklady.length > 1 ? 'průměr z dokladů' : 'podle dokladu' }
      else {
        if (a.palivo === 'jine') throw new ChybaVypoctu('Pro LPG, CNG a jiná paliva vyhláška cenu nestanoví. Zadejte cenu z dokladu.')
        const p = sazbaKeDni(s, 'phm_kc', j.datum)
        cena = zl(p[a.palivo]); mena = 'CZK'; zdroj = p.predpis
      }
      const mnozstvi = kolik.krat(spotreba)
      r.push({ popis: `${popis}: palivo${kde}`, detail: `${cz(mnozstvi)} ${jednotka} × ${cz(cena)} ${mena === 'CZK' ? 'Kč' : mena} (${zdroj})`, castka: mnozstvi.krat(cena), mena, skupina: 'auto', datum: j.datum, auto: { druh: 'palivo', mnozstvi, jednotka } })
    }
    palivo(km, crDoklady, 'CZK', '')
    palivo(kmZahr, zaDoklady, a.menaZahr || 'EUR', ' v zahraničí')
  }
  return r
}
