import vychozi from '../../podklady/sazby.json'

export type Pasma = { '5az12': number; nad12az18: number; nad18: number }
type Obdobi = { od: string; do: string; predpis: string }
export type StatSazba = { id: string; nazev: string; mena: string; sazba: number; zahrnuje?: string[] }
export type Sazby = {
  tuzemske_stravne_kc: (Obdobi & { minimum: Pasma; maximum_verejna_sfera: Pasma })[]
  nahrada_km_kc: (Obdobi & { osobni: string; jednostopa_a_trikolky: string })[]
  phm_kc: (Obdobi & { ba95: string; ba98: string; nafta: string; elektrina_kwh: string })[]
  zahranicni_stravne: (Obdobi & { sazby: StatSazba[] })[]
}
export type Druh = keyof Sazby
export const DRUHY: Druh[] = ['tuzemske_stravne_kc', 'nahrada_km_kc', 'phm_kc', 'zahranicni_stravne']
export const VYCHOZI_SAZBY = vychozi as unknown as Sazby

export class ChybaVypoctu extends Error {}

export const slug = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function ceskeDatum(d: string) {
  const [r, m, x] = d.split('-')
  return `${+x}. ${+m}. ${r}`
}

/** Jediné místo, kde se vybírá sazba. Nikdy nesahá po jiném období. */
export function sazbaKeDni<D extends Druh>(sazby: Sazby, druh: D, datum: string): Sazby[D][number] {
  const o = (sazby[druh] as Obdobi[]).find(x => x.od <= datum && datum <= x.do)
  if (!o) throw new ChybaVypoctu(`Pro den ${ceskeDatum(datum)} aplikace nemá sazby. Nahrajte vyhlášku v Nastavení.`)
  return o as Sazby[D][number]
}

/** Území, která vyhlášky v různých letech pojmenovaly jinak. */
const JINAK: Record<string, string[]> = {
  australie: ['australie-a-oceanie'],
  'severni-mariany': ['spolecenstvi-severnich-marian'],
  'spolecenstvi-severnich-marian': ['severni-mariany'],
  samoa: ['zapadni-samoa'],
  'zapadni-samoa': ['samoa'],
  'pitcairnuv-ostrov': ['pitcairnovy-ostrovy'],
  'pitcairnovy-ostrovy': ['pitcairnuv-ostrov'],
  'svaty-martin': ['svaty-martin-francouzska-cast'],
  'svaty-martin-francouzska-cast': ['svaty-martin'],
  'francouzska-zamorska-uzemi': ['francie'],
}

export function sazbaStatu(sazby: Sazby, stat: string, datum: string) {
  const o = sazbaKeDni(sazby, 'zahranicni_stravne', datum)
  for (const id of [stat, ...(Object.hasOwn(JINAK, stat) ? JINAK[stat] : [])]) {
    const s = o.sazby.find(x => x.id === id) ?? o.sazby.find(x => x.zahrnuje?.some(u => slug(u) === id))
    if (s) return { ...s, predpis: o.predpis, od: o.od, do: o.do, neuvedene: false }
  }
  const s = o.sazby.find(x => x.id === 'ostatni')
  if (!s) throw new ChybaVypoctu(`Pro zvolený stát chybí sazba ke dni ${ceskeDatum(datum)}.`)
  return { ...s, predpis: o.predpis, od: o.od, do: o.do, neuvedene: stat !== 'ostatni' }
}

/** Všechny státy a území ze všech období, seřazené česky. */
export function seznamStatu(sazby: Sazby): { id: string; nazev: string }[] {
  const m = new Map<string, string>()
  for (const o of [...sazby.zahranicni_stravne].reverse())
    for (const s of o.sazby) {
      if (!m.has(s.id)) m.set(s.id, s.id === 'ostatni' ? 'Jiné území, které vyhláška neuvádí' : s.nazev)
      for (const u of s.zahrnuje ?? []) {
        const i = slug(u)
        if (!m.has(i)) m.set(i, u[0].toUpperCase() + u.slice(1))
      }
    }
  return [...m].map(([id, nazev]) => ({ id, nazev })).sort((a, b) => a.nazev.localeCompare(b.nazev, 'cs'))
}

export function dalsiDen(d: string, o = 1) {
  return new Date(Date.parse(d + 'T00:00:00Z') + o * 864e5).toISOString().slice(0, 10)
}

/** Kontrola nahraného souboru. Vrací text chyby, nebo null. */
export function zkontrolujSazby(x: any): string | null {
  const datum = /^\d{4}-\d\d-\d\d$/
  const kladne = (v: unknown) => (typeof v === 'number' || typeof v === 'string') && /^\d+(\.\d+)?$/.test(String(v)) && Number(v) > 0
  if (!x || typeof x !== 'object') return 'Soubor neobsahuje sazby.'
  for (const druh of DRUHY) {
    const a = x[druh]
    if (!Array.isArray(a) || !a.length) return `V souboru chybí část „${druh}“.`
    const s = [...a].sort((p, q) => String(p?.od).localeCompare(String(q?.od)))
    for (let i = 0; i < s.length; i++) {
      const o = s[i]
      if (!datum.test(o?.od) || !datum.test(o?.do) || o.od > o.do || typeof o.predpis !== 'string') return `Část „${druh}“ má neplatné období.`
      if (i && dalsiDen(s[i - 1].do) !== o.od) return `V části „${druh}“ se období překrývají nebo mezi nimi chybí dny (${s[i - 1].do} a ${o.od}).`
      const cisla: unknown[] =
        druh === 'tuzemske_stravne_kc' ? [o.minimum, o.maximum_verejna_sfera].flatMap(p => [p?.['5az12'], p?.nad12az18, p?.nad18])
        : druh === 'nahrada_km_kc' ? [o.osobni, o.jednostopa_a_trikolky]
        : druh === 'phm_kc' ? [o.ba95, o.ba98, o.nafta, o.elektrina_kwh]
        : Array.isArray(o.sazby) && o.sazby.some((r: any) => r?.id === 'ostatni')
          && o.sazby.every((r: any) => typeof r?.id === 'string' && typeof r.nazev === 'string' && /^[A-Z]{3}$/.test(r.mena) && (r.zahrnuje === undefined || Array.isArray(r.zahrnuje)))
          ? o.sazby.map((r: any) => r.sazba) : [undefined]
      if (!cisla.every(kladne)) return `V části „${druh}“ od ${o.od} chybí některá sazba nebo není číslo.`
    }
  }
  return null
}
