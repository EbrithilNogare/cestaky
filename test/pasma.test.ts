import { expect, it } from 'vitest'
import { prectiOdkaz, vytvorOdkaz } from '../src/uloziste/odkaz'
import { precti, prazdnyStav, PRIBALENE } from '../src/uloziste/uloziste'
import { spocitej } from '../src/vypocet/cesta'
import { pocetNoci } from '../src/vypocet/dopocet'
import { navaz } from '../src/vypocet/navaznost'
import { novaCesta, VYCHOZI_NASTAVENI as N } from '../src/vypocet/nova'
import { casy, mestaStatu, naCesky, naMistni, pasmaCesty, posunUtc, srovnejPasma } from '../src/vypocet/pasma'
import { seznamStatu, VYCHOZI_SAZBY } from '../src/vypocet/sazby'
import type { Cesta } from '../src/vypocet/typy'

const cas = (x: string) => { const [d, t] = x.split(' '); return { d, t } }
const NY = 'America/New_York', LA = 'America/Los_Angeles', USA = 'spojene-staty-americke'
function letadlem(): Cesta {
  const c = novaCesta(N)
  Object.assign(c, { zahranicni: true, cilStat: USA, dopravaTam: 'letadlo', dopravaZpet: 'letadlo' })
  c.start.cas = cas('2026-06-01 08:00'); c.konec.cas = cas('2026-06-06 12:00')
  c.letyTam = [{ id: 'a', stat: '', odlet: cas('2026-06-01 10:00'), prilet: cas('2026-06-01 19:00') }]
  c.letyZpet = [{ id: 'b', stat: 'cz', odlet: cas('2026-06-06 01:00'), prilet: cas('2026-06-06 10:00') }]
  c.cil.cas = cas('2026-06-01 21:00'); c.zpet.cas = cas('2026-06-05 22:00')
  return c
}
const uprav = (c: Cesta, f: () => void) => { const p = pasmaCesty(c, true); f(); return srovnejPasma(p, c) }

it('převod zohlední letní čas i týdny, kdy ho USA a Evropa mají různě', () => {
  expect(naCesky(cas('2026-06-01 13:00'), NY)).toEqual(cas('2026-06-01 19:00'))
  expect(naCesky(cas('2026-01-15 13:00'), NY)).toEqual(cas('2026-01-15 19:00'))
  expect(naCesky(cas('2026-03-15 13:00'), NY)).toEqual(cas('2026-03-15 18:00'))
  expect(naCesky(cas('2026-10-28 13:00'), NY)).toEqual(cas('2026-10-28 18:00'))
  expect(naCesky(cas('2026-06-01 20:00'), NY)).toEqual(cas('2026-06-02 02:00'))
  expect(naMistni(cas('2026-12-31 18:00'), 'Asia/Tokyo')).toEqual(cas('2027-01-01 02:00'))
  expect(naCesky(cas('2026-06-01 12:00'), 'Asia/Kolkata')).toEqual(cas('2026-06-01 08:30'))
})
it('převod tam a zpět nic nezmění a neúplný čas nechá být', () => {
  for (let h = 0; h < 24 * 730; h += 7) {
    const x = { d: new Date(Date.UTC(2026, 0, 1, h)).toISOString().slice(0, 10), t: `${String(h % 24).padStart(2, '0')}:15` }
    // Hodina, která se na podzim opakuje, je nejednoznačná.
    if (['2026-10-25', '2027-10-31', '2026-03-29', '2027-03-28', '2026-11-01', '2027-11-07', '2026-03-08', '2027-03-14'].includes(x.d)) continue
    for (const z of [NY, 'Asia/Tokyo', 'Australia/Sydney', 'Europe/London']) expect(naCesky(naMistni(x, z), z)).toEqual(x)
  }
  expect(naCesky({ d: '2026-06-01', t: '' }, NY)).toEqual({ d: '2026-06-01', t: '' })
})
it('posun UTC platí pro zadané datum', () => {
  expect([posunUtc(cas('2026-11-11 15:11'), NY), posunUtc(cas('2026-11-11 15:11')), posunUtc(cas('2026-07-01 15:11'), NY), posunUtc(cas('2026-07-01 15:11'))]).toEqual(['UTC−5', 'UTC+1', 'UTC−4', 'UTC+2'])
  expect([posunUtc({ d: '2026-01-05', t: '' }, 'Asia/Kolkata'), posunUtc({ d: '2026-01-05', t: '' }, 'Europe/London'), posunUtc(cas('2026-01-05 10:00'), 'America/St_Johns')]).toEqual(['UTC+5:30', 'UTC+0', 'UTC−3:30'])
  for (const d of ['', '0202-01-04']) expect(posunUtc({ d, t: '08:00' }, 'Asia/Tokyo')).toBe('UTC+9')
})
it('rozepsaný rok se nepřevádí ani neposouvá', () => {
  for (const r of ['0002', '0020', '0202', '1895']) for (const f of [naCesky, naMistni]) for (const z of [NY, 'Asia/Tokyo', 'Europe/London']) expect(f({ d: `${r}-01-04`, t: '08:36' }, z)).toEqual({ d: `${r}-01-04`, t: '08:36' })
})
it('pásmo má každý stát ze sazeb kromě skupin území a všechna pásma prohlížeč zná', () => {
  const bez = seznamStatu(VYCHOZI_SAZBY).filter(s => mestaStatu(s.id) === null).map(s => s.id).sort()
  expect(bez).toEqual(['australie-a-oceanie', 'bouvetuv-ostrov', 'francouzska-jizni-a-antarkticka-uzemi', 'francouzska-zamorska-uzemi', 'hearduv-ostrov-a-mcdonaldovy-ostrovy', 'karibik-ostrovni-staty', 'ostatni'])
  for (const s of ['nemecko', 'rakousko', 'polsko', 'slovensko', 'kosovo']) expect(mestaStatu(s), s).toEqual([])
  expect(mestaStatu('velka-britanie')?.[0].zona).toBe('Europe/London'); expect(mestaStatu('constructor')).toBe(null)
})
it('odlet z Česka je český, přílet místní a zvolené město platí pro další časy', () => {
  const c = letadlem(), z = () => Object.fromEntries([...pasmaCesty(c)].map(([k, v]) => [k, v.zona]))
  expect(z()).toEqual({ start: '', 'a-odlet': '', 'a-prilet': NY, cil: NY, zpet: NY, 'b-odlet': NY, 'b-prilet': '', konec: '' })
  c.letyTam.push({ id: 'c', stat: '', odlet: cas(' '), prilet: { ...cas(' '), zona: LA } }); c.letyTam[0].stat = USA
  expect(z()).toMatchObject({ 'a-prilet': NY, 'c-odlet': NY, 'c-prilet': LA, cil: LA, zpet: LA, 'b-odlet': LA })
})
it('po změně státu, města i přepnutí na český čas zůstanou opsaná čísla', () => {
  const c = letadlem(); c.cilStat = ''; c.cil.cas = cas('2026-06-01 15:00')
  uprav(c, () => { c.cilStat = USA }); expect(c.cil.cas).toEqual(cas('2026-06-01 21:00'))
  uprav(c, () => { c.cil.cas = { ...c.cil.cas, zona: LA } }); expect(c.cil.cas).toMatchObject(cas('2026-06-02 00:00'))
  uprav(c, () => { c.cil.cas = { ...c.cil.cas, cesky: true } }); expect(c.cil.cas).toMatchObject(cas('2026-06-01 15:00'))
})
it('předvyplněný čas si nechá okamžik a po změně zdroje se přepočítá', () => {
  const c = letadlem(); c.cil.cas = { d: '', t: '' }; navaz(c, 'a-prilet', N)
  expect(c.cil.cas).toEqual({ ...cas('2026-06-01 19:00'), auto: true })
  for (const k of uprav(c, () => { c.letyTam[0].prilet = { ...c.letyTam[0].prilet, zona: LA } })) navaz(c, k, N)
  expect(c.letyTam[0].prilet).toMatchObject(cas('2026-06-01 22:00')); expect(c.cil.cas).toMatchObject(cas('2026-06-01 22:00'))
})
it('noci v hotelu se počítají podle místního data', () => {
  const c = letadlem(); c.cil.cas = naCesky(cas('2026-06-01 20:00'), NY)
  expect(c.cil.cas.d).toBe('2026-06-02'); expect(pocetNoci(c, N)).toBe(4)
})
it('volby pásma přežijí uložení i odkaz a výpočet se jimi nemění', async () => {
  const c = letadlem(), v = (x: Cesta) => JSON.stringify(spocitej(x, N, VYCHOZI_SAZBY, PRIBALENE).vyplata, (_, z) => typeof z === 'bigint' ? String(z) : z), pred = v(c)
  c.cil.cas = { ...c.cil.cas, zona: LA }; c.letyTam[0].prilet = { ...c.letyTam[0].prilet, cesky: true }
  expect(v(c)).toBe(pred)
  const s = prazdnyStav(); s.cesty = [c]; expect(precti(JSON.stringify(s))).toEqual(s)
  const o = await vytvorOdkaz(c, 'https://a.cz/'), x = (await prectiOdkaz(o.slice(o.indexOf('#'))))!
  expect(casy(x).map(y => y.cas)).toEqual(casy(c).map(y => y.cas))
})
it('město v poli Kam předvybere pásmo, ale vyplněný čas už nezmění', () => {
  const c = letadlem(), z = (k: string) => pasmaCesty(c).get(k)!.zona
  c.cil.misto = 'hotel u letiště, CHICAGO'; expect(['a-prilet', 'cil', 'zpet', 'b-odlet'].map(z)).toEqual(Array(4).fill('America/Chicago'))
  c.cil.misto = 'Miamisburg'; expect(z('cil')).toBe(NY)
  const pred = c.cil.cas; uprav(c, () => { c.cil.misto = 'San Francisco' })
  expect(c.cil.cas).toEqual({ ...pred, zona: NY }); expect(z('cil')).toBe(NY)
  c.zpet.cas = { d: '', t: '' }; expect(z('zpet')).toBe(LA)
})
