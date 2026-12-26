import { mistniCas } from './pasma'
import type { Cas, Cesta, Nastaveni } from './typy'
import { dalsiDen } from './sazby'
import { minuty, naCas } from './useky'

const DEN = /^\d{4}-\d\d-\d\d$/
/** Noci od příjezdu do cíle po odjezd zpět. Noci uvnitř přerušení hradí zaměstnanec. */
export function pocetNoci(c: Cesta, n: Nastaveni): number | null {
  // Noc se počítá podle místního data, české může být o den napřed.
  const mistni = (klic: string, x: Cas) => mistniCas(c, klic, x)
  const od = mistni('cil', c.cil.cas).d || c.start.cas.d, konec = mistni('zpet', c.zpet.cas).d || c.konec.cas.d
  if (!DEN.test(od) || !DEN.test(konec) || konec < od) return null
  const volno = n.hotelPriPreruseni ? [] : c.preruseni.map(p => [minuty(mistni(`${p.id}-od`, p.od)), minuty(mistni(`${p.id}-do`, p.do))])
  let r = 0
  for (let d = dalsiDen(od), i = 0; d <= konec && i < 999; d = dalsiDen(d), i++) {
    const pulnoc = minuty({ d, t: '00:00' })!
    if (!volno.some(([a, b]) => a !== null && b !== null && a <= pulnoc && pulnoc <= b)) r++
  }
  return r
}
/** Návrat se odhadne jako odjezd zpět plus doba, kterou trvala cesta tam. */
function odhadniNavrat(c: Cesta) {
  const [odjezd, prijezd, zpet] = [c.start.cas, c.cil.cas, c.zpet.cas].map(x => x.auto ? null : minuty(x))
  const k = c.konec.cas
  if (odjezd === null || prijezd === null || zpet === null || prijezd <= odjezd || (!k.auto && (k.d || k.t))) return
  // Čas, který uživatel sám zadal na cestě zpět, ví o návratu víc než odhad.
  const mezi = !c.zahranicni ? [] : c.dopravaZpet === 'letadlo' ? c.letyZpet.flatMap(l => [l.odlet, l.prilet]) : c.hraniceZpet.filter(h => !h.odhad).map(h => h.cas)
  if (mezi.some(x => !x.auto && (x.d || x.t))) return
  c.konec.cas = { ...naCas(zpet + prijezd - odjezd), auto: true, podleTam: true }
}
/** Obnoví údaje, které doplnila aplikace. Co uživatel zadal nebo potvrdil, se nemění. */
export function dopocitej(c: Cesta, n: Nastaveni) {
  odhadniNavrat(c)
  const [tam, zpet] = c.auto.jizdy
  if (c.auto.jizdy.length === 2 && zpet.kmAuto) { zpet.km = tam.km; zpet.kmZahr = tam.kmZahr }
  const hotely = c.vydaje.filter(v => v.druh === 'ubytovani'), celkem = pocetNoci(c, n)
  let zbyva = (celkem ?? 0) - hotely.filter(v => !v.nociAuto).reduce((s, v) => s + (/^\d+$/.test(v.noci.trim()) ? +v.noci : 0), 0)
  for (const v of hotely) if (v.nociAuto) { v.noci = zbyva > 0 ? String(zbyva) : ''; zbyva = 0 }
}
