import type { Cas, Cesta, Doprava, Nastaveni } from './typy'
import { casHranice } from './useky'

type Krok = { klic: string; cas: Cas; nastav: (x: Cas) => void; odhad?: boolean }
/** Časy jednoho směru v pořadí, jak jdou za sebou. */
function kroky(c: Cesta, smer: 'tam' | 'zpet', n: Nastaveni): Krok[] {
  const bod = (k: 'start' | 'cil' | 'zpet' | 'konec'): Krok => ({ klic: k, cas: c[k].cas, nastav: x => { c[k].cas = x } })
  const r = [bod(smer === 'tam' ? 'start' : 'zpet')]
  const S = smer === 'tam' ? 'Tam' : 'Zpet'
  if (c.zahranicni) {
    if (c[`doprava${S}`] === 'letadlo') for (const l of c[`lety${S}`]) r.push(
      { klic: `${l.id}-odlet`, cas: l.odlet, nastav: x => { l.odlet = x } }, { klic: `${l.id}-prilet`, cas: l.prilet, nastav: x => { l.prilet = x } })
    else c[`hranice${S}`].forEach((h, i) => r.push({ klic: h.id, cas: casHranice(c, smer, i, n), nastav: x => { h.cas = x }, odhad: h.odhad }))
  }
  return [...r, bod(smer === 'tam' ? 'cil' : 'konec')]
}

/** Přenese čas do navazujícího pole. Co uživatel zadal sám, se nikdy nepřepíše. */
export function navaz(c: Cesta, klic: string, n: Nastaveni) {
  for (const smer of ['tam', 'zpet'] as const) {
    const k = kroky(c, smer, n), i = k.findIndex(x => x.klic === klic)
    if (i < 0) continue
    let zdroj = k[i].cas, prvni = true
    if (!zdroj.d && !zdroj.t) return
    for (const x of k.slice(i + 1)) {
      if (x.odhad) {
        // Odhad cestou zpět se počítá od konce cesty, takže z něj jde převzít jen datum.
        zdroj = smer === 'tam' ? x.cas : { d: zdroj.d, t: '' }
        continue
      }
      const prazdne = !x.cas.d && !x.cas.t
      if (!x.cas.auto && !(prvni && prazdne)) return
      x.nastav({ d: zdroj.d, t: zdroj.t, auto: true, ...(x.cas.cesky && { cesky: true }), ...(x.cas.zona && { zona: x.cas.zona }) })
      prvni = false
    }
    return
  }
}

/** Doprava zpět se řídí cestou tam jen do chvíle, než ji uživatel vybere nebo na cestě zpět něco vyplní. */
export function zmenDopravuTam(c: Cesta, v: Doprava, n: Nastaveni) {
  const vyplneno = [c.konec.cas, c.zpet.cas, ...c.letyZpet.flatMap(l => [l.odlet, l.prilet]), ...c.hraniceZpet.filter(h => !h.odhad).map(h => h.cas)].some(x => !x.auto && (x.d || x.t))
    || c.letyZpet.length > 1 || c.hraniceZpet.length > 1
  if (!c.zpetRucne && !vyplneno) c.dopravaZpet = v
  c.dopravaTam = v
  navaz(c, 'start', n); navaz(c, 'zpet', n)
}

/** Předvyplněné časy, které nikdo nepotvrdil. */
export function predvyplnene(c: Cesta, n: Nastaveni): string[] {
  return (['tam', 'zpet'] as const).flatMap(s => kroky(c, s, n)).filter(x => !x.odhad && x.cas.auto && x.cas.t).map(x => x.klic)
}
