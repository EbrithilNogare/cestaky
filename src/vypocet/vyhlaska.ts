import { DRUHY, VYCHOZI_SAZBY, dalsiDen, slug, type Druh, type Pasma, type Sazby, type StatSazba } from './sazby'
import { naCislo } from './zlomek'

type Obdobi = { od: string; do: string; predpis: string; doPuvodne?: string }
const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince']
const posledni = <T,>(a: T[]) => a[a.length - 1]
const obdobi = (s: Sazby, d: Druh) => s[d] as Obdobi[]

/** Přidá nové období za poslední. Stará období se nikdy nemažou, jen se poslednímu případně zkrátí konec. */
export function pridejObdobi<D extends Druh>(s: Sazby, druh: D, nove: Omit<Sazby[D][number], 'do'>): Sazby {
  const a = [...s[druh]] as Obdobi[], p = posledni(a), od = (nove as unknown as Obdobi).od
  if (od <= p.od) throw new Error(`Nové sazby musí platit později než poslední uložené, které platí od ${p.od}.`)
  if (od > dalsiDen(p.do)) throw new Error(`Mezi ${p.do} a ${od} by chyběly sazby. Nejdřív nahrajte vyhlášku pro toto období.`)
  if (od <= p.do) a[a.length - 1] = { ...p, do: dalsiDen(od, -1), doPuvodne: p.do }
  a.push({ ...(nove as unknown as Obdobi), do: `${od.slice(0, 4)}-12-31` })
  return { ...s, [druh]: a }
}
/** Přidá z druhé sady jen období, která v první ještě nejsou. */
export function slouci(a: Sazby, b: Sazby): Sazby {
  let r = a
  for (const d of DRUHY) for (const o of b[d]) if (o.od > posledni(obdobi(r, d)).od) r = pridejObdobi(r, d, o)
  return r
}
/** Den, do kterého jsou známé všechny sazby. */
export const platiDo = (s: Sazby) => DRUHY.map(d => posledni(obdobi(s, d)).do).sort()[0]

const dodane = (d: Druh, od: string) => VYCHOZI_SAZBY[d].some(o => o.od === od)
/** Poslední období, které přidal uživatel. */
export function posledniPridane(s: Sazby): { od: string; predpis: string } | null {
  return DRUHY.map(d => ({ d, o: posledni(obdobi(s, d)) })).filter(x => !dodane(x.d, x.o.od)).map(x => x.o).sort((a, b) => b.od.localeCompare(a.od))[0] ?? null
}
export function odeberPosledni(s: Sazby): Sazby {
  const p = posledniPridane(s)
  if (!p) return s
  const r = { ...s } as Record<Druh, Obdobi[]>
  for (const d of DRUHY) {
    const o = posledni(r[d])
    if (o.od !== p.od || o.predpis !== p.predpis || dodane(d, o.od)) continue
    const a = r[d].slice(0, -1), { doPuvodne, ...z } = posledni(a)
    a[a.length - 1] = doPuvodne ? { ...z, do: doPuvodne } : z
    r[d] = a
  }
  return r as unknown as Sazby
}

const cisty = (t: string) => t.replace(/\u00a0/g, ' ').replace(/\u00ad/g, '').replace(/[ \t]+/g, m => m.includes('\t') ? '\t' : ' ')
export function ctiHlavicku(text: string): { predpis: string; od: string } {
  const t = cisty(text)
  // Za slovem „ruší“ jsou čísla starých vyhlášek, hledá se proto jen na začátku.
  const zac = t.slice(0, t.search(/Ministerstvo [^\n]* stanoví/) + 1 || 1500)
  const c = /(?:č\.\s*)?(\d{1,4}\/20\d\d)\s*Sb/.exec(zac)?.[1]
  const cislo = /(?:^|\n)\s*(\d{1,4})\s*\n\s*VYHLÁŠKA/.exec(t)?.[1], rok = /ze dne \d{1,2}\. ?[a-zěščřžýáíéúů]+ (20\d\d)/.exec(t)?.[1]
  const u = /nabývá účinnosti (?:dnem )?(\d{1,2})\. ?([a-zěščřžýáíéúů]+) (20\d\d)/.exec(t)
  const m = u ? MESICE.indexOf(u[2]) + 1 : 0
  return {
    predpis: cislo && rok ? `${cislo}/${rok} Sb.` : c ? `${c} Sb.` : '',
    od: u && m ? `${u[3]}-${String(m).padStart(2, '0')}-${u[1].padStart(2, '0')}` : '',
  }
}

export const POLE_TUZ = ['min1', 'min2', 'min3', 'max1', 'max2', 'max3', 'osobni', 'jednostopa', 'ba95', 'ba98', 'nafta', 'elektrina'] as const
export type Tuzemska = Record<(typeof POLE_TUZ)[number], string>
export function posledniTuzemska(s: Sazby): Tuzemska {
  const t = posledni(s.tuzemske_stravne_kc), k = posledni(s.nahrada_km_kc), p = posledni(s.phm_kc), c = (x: string | number) => String(x).replace('.', ',')
  const q = (x: Pasma) => [x['5az12'], x.nad12az18, x.nad18].map(c)
  const [min1, min2, min3] = q(t.minimum), [max1, max2, max3] = q(t.maximum_verejna_sfera)
  return { min1, min2, min3, max1, max2, max3, osobni: c(k.osobni), jednostopa: c(k.jednostopa_a_trikolky), ba95: c(p.ba95), ba98: c(p.ba98), nafta: c(p.nafta), elektrina: c(p.elektrina_kwh) }
}
/** Přečte vyhlášku MPSV. Vrací jen to, co v textu našel. */
export function ctiTuzemskou(text: string): Partial<Tuzemska> {
  const t = cisty(text).replace(/\s+/g, ' '), r: Partial<Tuzemska> = {}, C = '(\\d+(?:,\\d+)?)'
  const najdi = (k: keyof Tuzemska, re: string) => { const m = new RegExp(re).exec(t); if (m) r[k] = m[1] }
  const pasma = ['5 až 12', 'déle než 12', 'déle než 18']
  pasma.forEach((p, i) => {
    najdi(`min${i + 1}` as keyof Tuzemska, `(?<!až )\\b${C} Kč,? trvá-li pracovní cesta ${p}`)
    const m = new RegExp(`${C} Kč až ${C} Kč,? trvá-li pracovní cesta ${p}`).exec(t)
    if (m) { r[`max${i + 1}` as keyof Tuzemska] = m[2]; r[`min${i + 1}` as keyof Tuzemska] ??= m[1] }
  })
  najdi('jednostopa', `jednostopých vozidel a tříkolek ${C} Kč`)
  najdi('osobni', `osobních silničních motorových vozidel ${C} Kč`)
  najdi('ba95', `${C} Kč za 1 litr benzinu automobilového 95`)
  najdi('ba98', `${C} Kč za 1 litr benzinu automobilového 98`)
  najdi('nafta', `${C} Kč za 1 litr motorové nafty`)
  najdi('elektrina', `${C} Kč za 1 kilowatthodinu`)
  return r
}
/** Uloží tuzemské sazby. V průběhu roku založí nové období jen tam, kde se něco změnilo. */
export function pridejTuzemskou(s: Sazby, od: string, predpis: string, v: Tuzemska): Sazby {
  const stara = posledniTuzemska(s)
  for (const k of POLE_TUZ) { const z = naCislo(v[k]); if (!z || z.nula || z.zaporne) throw new Error('Všechny sazby musí být kladná čísla.') }
  const n = (k: keyof Tuzemska) => Number(naCislo(v[k])!.text())
  if (n('min1') >= n('min2') || n('min2') >= n('min3')) throw new Error('Stravné musí růst s délkou cesty. Zkontrolujte tři pásma.')
  if (n('max1') < n('min1') || n('max2') < n('min2') || n('max3') < n('min3')) throw new Error('Horní hranice stravného nesmí být nižší než dolní.')
  const d = (k: keyof Tuzemska) => naCislo(v[k])!.text()
  const zmena = (...k: (keyof Tuzemska)[]) => k.some(x => naCislo(stara[x])!.porovnej(naCislo(v[x])!) !== 0)
  let r = s
  if (od > posledni(s.tuzemske_stravne_kc).do || zmena('min1', 'min2', 'min3', 'max1', 'max2', 'max3'))
    r = pridejObdobi(r, 'tuzemske_stravne_kc', { od, predpis, minimum: { '5az12': n('min1'), nad12az18: n('min2'), nad18: n('min3') }, maximum_verejna_sfera: { '5az12': n('max1'), nad12az18: n('max2'), nad18: n('max3') } })
  if (od > posledni(s.nahrada_km_kc).do || zmena('osobni', 'jednostopa')) r = pridejObdobi(r, 'nahrada_km_kc', { od, predpis, osobni: d('osobni'), jednostopa_a_trikolky: d('jednostopa') })
  if (od > posledni(s.phm_kc).do || zmena('ba95', 'ba98', 'nafta', 'elektrina')) r = pridejObdobi(r, 'phm_kc', { od, predpis, ba95: d('ba95'), ba98: d('ba98'), nafta: d('nafta'), elektrina_kwh: d('elektrina') })
  if (r === s) throw new Error('Sazby jsou stejné jako poslední uložené, není co přidat.')
  return r
}

const ID: Record<string, string> = { 'australie-a-oceanie-ostrovni-staty': 'australie-a-oceanie' }
function seznam(t: string): string[] {
  const r: string[] = []; let h = 0, b = ''
  for (const z of t) { h += +(z === '(') - +(z === ')'); if (z === ',' && !h) { r.push(b.trim()); b = '' } else b += z }
  return [...r, b.trim()].filter(Boolean)
}
export type Zahranicni = { sazby: StatSazba[]; uzemiPrevzata: boolean }
/** Přečte přílohu vyhlášky MF: řádky „stát, měna, sazba“ a poznámky o zařazení území. */
export function ctiZahranicni(text: string, minule: StatSazba[]): Zahranicni | null {
  const t = cisty(text), sazby: StatSazba[] = [], poznamka: Record<string, string> = {}
  for (const radek of t.split(/\r?\n/)) {
    const m = /^\s*(\p{Lu}[^\d\t]*?)\s*(?:(\d+)\s*\))?\s+([A-Z]{3})\s+(?:\p{L}[\p{L} ]*?\s+)?(\d{1,4})\s*$/u.exec(radek)
    if (!m) continue
    const nazev = m[1].trim(), i = slug(nazev), id = i.startsWith('ostatni-') ? 'ostatni' : ID[i] ?? i
    if (sazby.some(s => s.id === id)) return null
    sazby.push({ id, nazev, mena: m[3], sazba: Number(m[4]) })
    if (m[2]) poznamka[m[2]] = id
  }
  if (sazby.length < 100 || !sazby.some(s => s.id === 'ostatni')) return null
  const jeden = t.replace(/\s+/g, ' '), dej = (id: string | undefined, u: string) => { const s = sazby.find(x => x.id === id); if (s) s.zahrnuje = seznam(u) }
  for (const m of jeden.matchAll(/(\d+)\) ?(?:Včetně: )?(\p{Lu}[^.]*?,[^.]*|Alandy)\./gu)) dej(poznamka[m[1]], m[2])
  for (const m of jeden.matchAll(/Sazba pro (.{3,60}?) se vztahuje na následující státy a území: ([^.]*)\./g))
    dej(sazby.find(s => slug(m[1]).slice(0, 7) === s.id.slice(0, 7))?.id, m[2])
  const uzemiPrevzata = !sazby.some(s => s.zahrnuje)
  if (uzemiPrevzata) for (const s of sazby) { const p = minule.find(x => x.id === s.id)?.zahrnuje; if (p) s.zahrnuje = p }
  return { sazby, uzemiPrevzata }
}
export function rozdily(stare: StatSazba[], nove: StatSazba[]) {
  const S = new Map(stare.map(s => [s.id, s])), N = new Map(nove.map(s => [s.id, s]))
  return {
    zmeny: nove.filter(s => { const p = S.get(s.id); return p && (p.sazba !== s.sazba || p.mena !== s.mena) }).map(s => ({ nazev: s.nazev, stara: `${S.get(s.id)!.sazba} ${S.get(s.id)!.mena}`, nova: `${s.sazba} ${s.mena}` })),
    pribyly: nove.filter(s => !S.has(s.id)).map(s => s.nazev), zmizely: stare.filter(s => !N.has(s.id)).map(s => s.nazev),
  }
}
