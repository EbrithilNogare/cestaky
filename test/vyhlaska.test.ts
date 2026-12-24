import { describe, expect, it } from 'vitest'
import v283 from './vyhlasky/283-2026.txt?raw'
import v301 from './vyhlasky/301-2026.txt?raw'
import v489 from './vyhlasky/489-2025.txt?raw'
import { VYCHOZI_SAZBY as S, sazbaKeDni, sazbaStatu, zkontrolujSazby } from '../src/vypocet/sazby'
import { ctiHlavicku, ctiTuzemskou, ctiZahranicni, odeberPosledni, posledniPridane, posledniTuzemska, pridejObdobi, pridejTuzemskou, rozdily, slouci } from '../src/vypocet/vyhlaska'

const [z26, z27] = S.zahranicni_stravne.map(o => o.sazby)
const bez = (a: typeof z27) => a.map(({ id, mena, sazba }) => ({ id, mena, sazba }))
describe('čtení skutečných vyhlášek', () => {
  it('hlavička', () => { expect(ctiHlavicku(v283)).toEqual({ predpis: '283/2026 Sb.', od: '2027-01-01' }); expect(ctiHlavicku(v301)).toEqual({ predpis: '301/2026 Sb.', od: '2027-01-01' }); expect(ctiHlavicku(v489)).toEqual({ predpis: '489/2025 Sb.', od: '2026-01-01' }) })
  it('zahraniční sazby obou let', () => { expect(bez(ctiZahranicni(v283, z26)!.sazby)).toEqual(bez(z27)); expect(bez(ctiZahranicni(v489, [])!.sazby)).toEqual(bez(z26)) })
  it('zařazená území', () => {
    const f = (s: typeof z27, id: string) => s.find(x => x.id === id)?.zahrnuje?.length
    const n = ctiZahranicni(v283, [])!.sazby
    for (const id of ['cina', 'dansko', 'finsko', 'francie', 'velka-britanie', 'spojene-staty-americke', 'australie-a-oceanie', 'karibik-ostrovni-staty']) expect([id, Math.abs((f(n, id) ?? 0) - f(z27, id)!) <= 1]).toEqual([id, true])
  })
  it('text z PDF oddělený mezerami', () => expect(bez(ctiZahranicni(v283.replace(/\t/g, ' '), z26)!.sazby)).toEqual(bez(z27)))
  it('tuzemská', () => expect(ctiTuzemskou(v301)).toEqual({ min1: '162', min2: '245', min3: '385', max1: '192', max2: '296', max3: '460', osobni: '6', jednostopa: '1,60', ba95: '39,70', ba98: '43,30', nafta: '44,90', elektrina: '6,50' }))
  it('cizí text odmítne', () => { expect(ctiZahranicni('Dobrý den', z27)).toBeNull(); expect(ctiZahranicni(v283.slice(0, 1500), z27)).toBeNull(); expect(ctiTuzemskou('Dobrý den')).toEqual({}) })
})
describe('přidání období', () => {
  const nove = z27.map(s => s.id === 'italie' ? { ...s, sazba: 60 } : s)
  const s28 = pridejTuzemskou(pridejObdobi(S, 'zahranicni_stravne', { od: '2028-01-01', predpis: '1/2027 Sb.', sazby: nove }), '2028-01-01', '2/2027 Sb.', { ...posledniTuzemska(S), min1: '170' })
  it('nový rok platí a staré sazby zůstaly', () => {
    expect(zkontrolujSazby(s28)).toBeNull()
    expect(['2026-05-01', '2027-12-31', '2028-01-01'].map(d => [sazbaStatu(s28, 'italie', d).sazba, sazbaKeDni(s28, 'tuzemske_stravne_kc', d).minimum['5az12']])).toEqual([[55, 155], [55, 162], [60, 170]])
    expect(rozdily(z27, nove).zmeny).toEqual([{ nazev: 'Itálie', stara: '55 EUR', nova: '60 EUR' }])
  })
  it('změna během roku založí období jen u paliv', () => {
    const s = pridejTuzemskou(S, '2027-06-01', '9/2027 Sb.', { ...posledniTuzemska(S), nafta: '55' })
    expect([s.phm_kc.length - S.phm_kc.length, s.nahrada_km_kc.length - S.nahrada_km_kc.length]).toEqual([1, 0])
    expect(['2027-05-31', '2027-06-01'].map(d => sazbaKeDni(s, 'phm_kc', d).nafta)).toEqual(['44.90', '55.00']); expect(zkontrolujSazby(s)).toBeNull()
    expect(odeberPosledni(s)).toEqual(S)
  })
  it('odebrání vrátí původní stav, dodané sazby odebrat nejde', () => { expect(odeberPosledni(odeberPosledni(s28))).toEqual(S); expect(posledniPridane(S)).toBeNull(); expect(odeberPosledni(S)).toBe(S) })
  it('mezeru, starší datum ani nesmysl nepustí', () => {
    const t = posledniTuzemska(S)
    expect(() => pridejTuzemskou(S, '2029-01-01', 'x', t)).toThrow(/chyběly/); expect(() => pridejTuzemskou(S, '2026-06-01', 'x', { ...t, nafta: '1' })).toThrow(/později/)
    expect(() => pridejTuzemskou(S, '2028-01-01', 'x', { ...t, min1: '900' })).toThrow(/růst/); expect(() => pridejTuzemskou(S, '2027-06-01', 'x', t)).toThrow(/stejné/)
  })
  it('sloučení nic staršího nezmění', () => { expect(slouci(S, s28).zahranicni_stravne.length).toBe(3); expect(slouci(s28, S)).toBe(s28) })
})
