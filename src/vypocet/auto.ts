import { NULA, Zlomek, naCislo, soucet, zl } from './zlomek'
import { ChybaVypoctu, sazbaKeDni, type Sazby } from './sazby'
import { firma } from './stravne'
import type { Limit } from './ubytovani'
import type { Cesta, Nastaveni } from './typy'

export type Polozka = { popis: string; detail: string; /** Z čeho se skládají čísla v `detail`. */ rozpis?: string[]; castka: Zlomek; mena: string; skupina: 'stravne' | 'kapesne' | 'jizdne' | 'ubytovani' | 'mhd' | 'vedlejsi' | 'auto'; datum?: string; limit?: Limit; auto?: { druh: 'km' | 'palivo'; mnozstvi: Zlomek; jednotka: string } }

/** Ceny z dokladů oddělené středníkem, mezerou nebo novým řádkem. */
export function cenyDokladu(t: string): Zlomek[] | null {
  const a = t.split(/[;\s]+/).filter(Boolean).map(naCislo)
  return a.every(x => x && !x.zaporne && !x.nula) ? (a as Zlomek[]) : null
}
const prumer = (a: Zlomek[]) => soucet(a).deleno(zl(a.length))
const cz = (z: Zlomek, m = 2) => z.text(m).replace('.', ',')
/** Aspoň dvě desetinná místa a víc jen tehdy, když jinak by se číslo zkreslilo: „5,90“, „6,785“. */
const presne = (z: Zlomek) => cz(z, [2, 3].find(m => zl(z.text(m)).porovnej(z) === 0) ?? 4)
const PALIVO = { ba95: 'benzinu 95', ba98: 'benzinu 98', nafta: 'nafty', elektrina_kwh: 'elektřiny', jine: 'paliva' }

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
    const zaklad = zl(a.vozidlo === 'jednostopa' ? o.jednostopa_a_trikolky : vlastni || o.osobni)
    const pred = a.vozidlo === 'nakladni' ? zaklad.krat(zl(2)) : zaklad
    const sazba = a.prives ? pred.krat(zl('1.15')) : pred
    const puvod = vlastni ? 'firemní sazba' : o.predpis
    let slozeni = `${presne(zaklad)} Kč (${puvod})`
    if (a.vozidlo === 'nakladni') slozeni = `2 × ${slozeni} za nákladní auto, autobus nebo traktor (§ 157 odst. 5 zákoníku práce)`
    if (a.prives) slozeni += ` + ${presne(sazba.minus(pred))} Kč, tj. 15 % za přívěs (§ 157 odst. 4 zákoníku práce)`
    const rozpis = [a.vozidlo === 'nakladni' || a.prives ? `Sazba ${presne(sazba)} Kč za km = ${slozeni}` : `Sazba za km ${presne(sazba)} Kč (${puvod}, § 157 odst. 4 zákoníku práce)`]
    if (!km.nula && !kmZahr.nula) rozpis.unshift(`${cz(km, 0)} km v ČR + ${cz(kmZahr, 0)} km v zahraničí = ${cz(vse, 0)} km`)
    const popis = j.popis || 'Jízda'
    r.push({ popis: `${popis}: náhrada za km`, detail: `${cz(vse, 0)} km × ${presne(sazba)} Kč`, rozpis, castka: vse.krat(sazba), mena: 'CZK', skupina: 'auto', datum: j.datum, auto: { druh: 'km', mnozstvi: vse, jednotka: 'km' } })
    const palivo = (kolik: Zlomek, doklady: Zlomek[], mena: string, kde: string) => {
      if (kolik.nula || spotreba.nula) return
      let cena: Zlomek, zdroj: string
      if (doklady.length) { cena = prumer(doklady); zdroj = doklady.length > 1 ? `průměr z dokladů (${doklady.map(presne).join(' + ')}) ÷ ${doklady.length}` : 'podle dokladu' }
      else {
        if (a.palivo === 'jine') throw new ChybaVypoctu('Pro LPG, CNG a jiná paliva vyhláška cenu nestanoví. Zadejte cenu z dokladu.')
        const p = sazbaKeDni(s, 'phm_kc', j.datum)
        cena = zl(p[a.palivo]); mena = 'CZK'; zdroj = `průměrná cena ${PALIVO[a.palivo]} bez dokladu podle ${p.predpis}`
      }
      const mnozstvi = kolik.krat(spotreba)
      r.push({ popis: `${popis}: palivo${kde}`, detail: `${cz(mnozstvi)} ${jednotka} × ${cz(cena)} ${mena === 'CZK' ? 'Kč' : mena}`, rozpis: [
        `${cz(mnozstvi)} ${jednotka} = ${cz(kolik, 0)} km × ${presne(spotreba.krat(zl(100)))} ${jednotka} na 100 km, spotřeba z technického průkazu (§ 158 odst. 4 zákoníku práce)`,
        `Cena za ${jednotka === 'l' ? 'litr' : jednotka} ${cz(cena)} ${mena === 'CZK' ? 'Kč' : mena}: ${zdroj} (§ 158 odst. 3 zákoníku práce)`,
      ], castka: mnozstvi.krat(cena), mena, skupina: 'auto', datum: j.datum, auto: { druh: 'palivo', mnozstvi, jednotka } })
    }
    palivo(km, crDoklady, 'CZK', '')
    palivo(kmZahr, zaDoklady, a.menaZahr || 'EUR', ' v zahraničí')
  }
  return r
}
