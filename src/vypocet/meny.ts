import { Zlomek, naCislo } from './zlomek'
import { dalsiDen } from './sazby'
import type { Cesta } from './typy'

/** V těchto měnách se vyplácí. Ostatní se kurzem ČNB převádějí na koruny. */
export const ZACHOVANE = ['CZK', 'EUR', 'USD', 'GBP', 'CHF', 'NOK']
export const zachovana = (m: string) => ZACHOVANE.includes(m)

/** datum → měna → [množství, kurz] */
export type Listky = Record<string, Record<string, [string, string]>>
/** Kurz ČNB: `mnozstvi` jednotek měny = `hodnota` Kč, vyhlášený dne `datum`. */
export type Kurz = { zaJednotku: Zlomek; mnozstvi: string; hodnota: string; datum: string; rucni: boolean }

const iso = (t: string) => {
  const m = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})/.exec(t)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null
}
/** Roční soubor ČNB. Hlavička se může uprostřed roku opakovat. */
export function ctiRocni(t: string): Listky {
  const r: Listky = {}
  let h: [string, string][] = []
  for (const radek of t.split(/\r?\n/)) {
    const b = radek.split('|')
    if (b[0] === 'Datum') { h = b.slice(1).map(x => x.trim().split(' ') as [string, string]); continue }
    const d = iso(b[0])
    if (!d || !h.length) continue
    r[d] = {}
    b.slice(1).forEach((k, i) => { if (naCislo(k) && h[i]) r[d][h[i][1]] = [h[i][0], k.trim()] })
  }
  return r
}
/** Zkopírovaný denní lístek z webu ČNB, z textového souboru i z tabulky. */
export function ctiVlozeny(t: string): Listky | null {
  if (/^Datum\|/m.test(t)) { const r = ctiRocni(t); return Object.keys(r).length ? r : null }
  const d = iso(t)
  if (!d) return null
  const l: Record<string, [string, string]> = {}
  for (const m of t.matchAll(/(\d+)[|\t ]+([A-Z]{3})[|\t ]+(\d+[.,]\d+)/g)) l[m[2]] = [m[1], m[3]]
  return Object.keys(l).length ? { [d]: l } : null
}

function velikonocniNedele(r: number) {
  const a = r % 19, b = Math.floor(r / 100), c = r % 100, d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7, f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114
  return `${r}-${String(Math.floor(f / 31)).padStart(2, '0')}-${String((f % 31) + 1).padStart(2, '0')}`
}
/** V tyto dny ČNB kurzy nevyhlašuje. */
export function volno(d: string) {
  const t = new Date(d + 'T00:00:00Z').getUTCDay()
  if (t === 0 || t === 6) return true
  if (['01-01', '05-01', '05-08', '07-05', '07-06', '09-28', '10-28', '11-17', '12-24', '12-25', '12-26'].includes(d.slice(5))) return true
  const v = velikonocniNedele(+d.slice(0, 4))
  return d === dalsiDen(v, -2) || d === dalsiDen(v, 1)
}

const maZalohu = (c: Cesta) => { const z = naCislo(c.zaloha.castka); return !!z && !z.nula && !!c.zaloha.datum }
/** Den rozhodný pro kurz: převzetí zálohy, jinak počátek cesty (§ 183 a 184). */
export const denKurzu = (c: Cesta) => maZalohu(c) ? c.zaloha.datum : c.start.cas.d
export const duvodKurzu = (c: Cesta) => maZalohu(c) ? 'den vyplacení zálohy' : 'počátek cesty'

export function najdiKurz(mena: string, c: Cesta, listky: Listky): Kurz | null {
  if (mena === 'CZK') return { zaJednotku: Zlomek.z(1n), mnozstvi: '1', hodnota: '1', datum: '', rucni: false }
  const den = denKurzu(c)
  if (!den) return null
  const kurz = (hodnota: string, mnozstvi: string, datum: string, rucni: boolean): Kurz | null => {
    const a = naCislo(hodnota), b = naCislo(mnozstvi || '1')
    return a && b && !a.nula && !b.nula && !a.zaporne && !b.zaporne ? { zaJednotku: a.deleno(b), mnozstvi: mnozstvi || '1', hodnota: hodnota.trim().replace('.', ','), datum, rucni } : null
  }
  // Zpět se jde jen přes víkendy a svátky, chybějící pracovní den se nedomýšlí.
  let d: string | null = den
  while (d && !listky[d]) d = volno(d) ? dalsiDen(d, -1) : null
  const l = d && listky[d][mena]
  if (d && l) return kurz(l[1], l[0], d, false)
  const r = c.kurzy[mena]
  return r?.kurz && r.datum === den ? kurz(r.kurz, r.mnozstvi, den, true) : null
}
