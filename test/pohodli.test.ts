import { expect, it } from 'vitest'
import { castkyText, prectiOdkaz, vytvorOdkaz, zkratka } from '../src/uloziste/odkaz'
import { odpovida, tabulka } from '../src/uloziste/prehled'
import { precti, prazdnyStav, PRIBALENE } from '../src/uloziste/uloziste'
import { crc32, sesit } from '../src/uloziste/xlsx'
import { spocitej } from '../src/vypocet/cesta'
import { dopocitej, pocetNoci } from '../src/vypocet/dopocet'
import { MENY, moznostiStatu, nabidni, najdi, vlastniMena, vlastniStat, znamaMena } from '../src/vypocet/hledani'
import { zkontroluj } from '../src/vypocet/kontrola'
import { kopieCesty, novaCesta, VYCHOZI_NASTAVENI as N } from '../src/vypocet/nova'
import { seznamStatu, VYCHOZI_SAZBY } from '../src/vypocet/sazby'
import type { Vydaj } from '../src/vypocet/typy'

const cas = (d: string, t: string) => ({ d, t })
const hotel = (x: Partial<Vydaj> = {}): Vydaj => ({ id: 'h', druh: 'ubytovani', popis: '', datum: '', castka: '3000', mena: 'CZK', zaPreruseni: '', noci: '', oblast: '', souhlas: false, souhlasil: '', nociAuto: true, ...x })
function cesta() {
  const c = novaCesta(N)
  c.start = { misto: 'Praha', cas: cas('2026-03-02', '06:00') }; c.cil = { misto: 'Žďár', cas: cas('2026-03-02', '09:00') }
  c.zpet = { misto: '', cas: cas('2026-03-05', '15:00') }; c.konec = { misto: '', cas: cas('2026-03-05', '18:00') }
  return c
}
const staty = moznostiStatu(seznamStatu(VYCHOZI_SAZBY)), prvni = (m: typeof staty, q: string) => najdi(m, q)[0]?.id

it('našeptávač nehledí na diakritiku ani velikost písmen a nabídne nejlepší shodu první', () => {
  for (const [q, id] of [['RAK', 'rakousko'], ['spanel', 'spanelsko'], ['Švý', 'svycarsko'], ['usa', 'spojene-staty-americke'], ['anglie', 'velka-britanie'], ['holand', 'nizozemsko'], ['arabske emi', 'spojene-arabske-emiraty'], ['slovi', 'slovinsko']]) expect(prvni(staty, q), q).toBe(id)
  for (const [q, id] of [['eur', 'EUR'], ['kc', undefined], ['kor', 'CZK'], ['forint', 'HUF'], ['zloty', 'PLN'], ['usd', 'USD'], ['dolar', 'USD'], ['libra', 'GBP']]) expect(prvni(MENY, q!), q).toBe(id)
  expect(najdi(staty, 'xyz')).toEqual([])
  expect(najdi(staty, '')[0].id).toBe('slovensko')
})
it('seznam měn zná všechny měny ze sazeb i z kurzů a na neznámou jen upozorní', () => {
  for (const o of VYCHOZI_SAZBY.zahranicni_stravne) for (const s of o.sazby) expect(znamaMena(s.mena)).toBe(true)
  for (const m of Object.keys(PRIBALENE['2026-01-02'])) if (m !== 'XDR') expect(znamaMena(m), m).toBe(true)
  const c = cesta(); c.zaloha = { castka: '12', mena: 'JHK', datum: '2026-03-01' }
  const z = zkontroluj(c, N).filter(z => z.pole === 'zaloha'); expect(z.map(x => x.chyba)).toEqual([false]); expect(z[0].text).toContain('JHK')
  c.zaloha.mena = ''; expect(zkontroluj(c, N).some(z => z.chyba && z.text === 'Vyberte měnu.')).toBe(true)
})
it('nabídne i vlastní text, ale jen když v seznamu není', () => {
  const m = (t: string) => nabidni(MENY, t, vlastniMena).at(-1), s = (t: string) => nabidni(staty, t, vlastniStat).at(-1)
  expect(m('jhk')).toEqual({ id: 'JHK', nazev: 'jhk', vlastni: true })
  expect(m('eur')?.vlastni).toBeUndefined(); expect(s('NEMECKO')?.vlastni).toBeUndefined()
  expect(s(' Horní  Dolní ')).toEqual({ id: 'Horní Dolní', nazev: 'Horní Dolní', vlastni: true })
  expect(s('česko')?.id).toBe('cz'); expect(nabidni(staty, 'xyz')).toEqual([]); expect(nabidni(staty, '', vlastniStat).some(x => x.vlastni)).toBe(false)
  expect(nabidni(staty, 'rak', vlastniStat).map(x => x.id)).toEqual(['rakousko', 'irak', 'rak'])
})
it('vlastní stát se spočítá sazbou neuvedených území a vlastní měna ručním kurzem', () => {
  const c = cesta(); Object.assign(c, { zahranicni: true, cilStat: 'constructor' })
  c.hraniceTam = [{ id: 'a', stat: '', cas: cas('2026-03-02', '07:00'), odhad: false }]; c.hraniceZpet = [{ id: 'b', stat: 'cz', cas: cas('2026-03-05', '17:00'), odhad: false }]
  c.vydaje = [hotel({ druh: 'vedlejsi', castka: '10', mena: 'JHK', nociAuto: undefined })]
  const v = () => spocitej(c, N, VYCHOZI_SAZBY, PRIBALENE)
  expect(v().zpravy.filter(z => z.chyba)).toEqual([]); expect(v().zpravy.some(z => z.text.includes('neuvádí'))).toBe(true)
  expect(v().vyplata.find(x => x.mena === 'CZK')?.castka).toBe(null)
  c.kurzy = { JHK: { kurz: '3', mnozstvi: '1', datum: '2026-03-02' } }
  expect(v().vyplata.find(x => x.mena === 'CZK')?.castka?.text(0)).toBe(String(30 + Number(v().stravne.tuz.text(0))))
  c.cilStat = 'cz'; expect(v().zpravy.some(z => z.chyba && z.pole === 'cilStat')).toBe(true)
})
it('počet nocí se bere z délky cesty, bez nocí v přerušení', () => {
  const c = cesta()
  expect(pocetNoci(c, N)).toBe(3)
  c.preruseni = [{ id: 'p', od: cas('2026-03-03', '16:00'), do: cas('2026-03-04', '08:00'), duvod: '' }]
  expect(pocetNoci(c, N)).toBe(2)
  expect(pocetNoci(c, { ...N, hotelPriPreruseni: true })).toBe(3)
  expect(pocetNoci(novaCesta(N), N)).toBe(null)
})
it('doplněné noci se přepočítávají, zadané nikdy', () => {
  const c = cesta(); c.vydaje = [hotel(), hotel({ id: 'h2', nociAuto: undefined, noci: '1' })]
  dopocitej(c, N); expect(c.vydaje.map(v => v.noci)).toEqual(['2', '1'])
  c.zpet.cas.d = c.konec.cas.d = '2026-03-07'; dopocitej(c, N); expect(c.vydaje.map(v => v.noci)).toEqual(['4', '1'])
  expect(zkontroluj(c, N).some(z => !z.chyba && z.text.includes('Počet nocí je spočítaný'))).toBe(true)
  delete c.vydaje[0].nociAuto; c.zpet.cas.d = '2026-03-04'; dopocitej(c, N); expect(c.vydaje[0].noci).toBe('4')
})
it('kilometry zpět se přebírají jen do nepotvrzené jízdy', () => {
  const c = cesta(); c.auto.jizdy = [{ id: 'a', datum: '', popis: '', km: '170', kmZahr: '700' }, { id: 'b', datum: '', popis: '', km: '', kmZahr: '', kmAuto: true }]
  dopocitej(c, N); expect(c.auto.jizdy[1]).toMatchObject({ km: '170', kmZahr: '700' })
  delete c.auto.jizdy[1].kmAuto; c.auto.jizdy[0].km = '5'; dopocitej(c, N); expect(c.auto.jizdy[1].km).toBe('170')
})
it('značky doplnění, stav i částka přežijí uložení a odkaz', async () => {
  const c = cesta(); c.stav = 'proplacena'; c.prislo = 'CZK 10.00;EUR -5.50'; c.vydaje = [hotel({ noci: '3' })]
  c.auto.jizdy = [{ id: 'a', datum: '', popis: '', km: '1', kmZahr: '' }, { id: 'b', datum: '', popis: '', km: '1', kmZahr: '', kmAuto: true }]
  const s = prazdnyStav(); s.cesty = [c]
  expect(precti(JSON.stringify(s))).toEqual(s)
  const o = await vytvorOdkaz(c, 'https://a.cz/', 'CZK 7.00'), x = (await prectiOdkaz(o.slice(o.indexOf('#'))))!
  expect([x.stav, x.prislo, x.vydaje[0].nociAuto, x.auto.jizdy[1].kmAuto]).toEqual(['nova', 'CZK 7.00', true, true])
  expect(zkratka(x)).toBe(zkratka(c))
  expect([kopieCesty(c).stav, kopieCesty(c).prislo]).toEqual(['nova', ''])
})
it('starší data bez nových údajů a podvržené hodnoty se načtou bezpečně', () => {
  const { stav: _, prislo: _p, ...stara } = cesta()
  const n = (x: object) => precti(JSON.stringify({ verze: 1, cesty: [x] }))!.cesty[0]
  expect([n(stara).stav, n(stara).prislo]).toEqual(['nova', ''])
  expect([n({ ...stara, stav: 'toString', prislo: 'CZK abc' }).stav, n({ ...stara, prislo: 'CZK 1.00;' }).prislo]).toEqual(['nova', ''])
})
it('částka odesílatele se liší, když má příjemce jiné limity', () => {
  const c = cesta(); c.vydaje = [hotel({ castka: '4000', noci: '3' })]
  const v = (n = N) => castkyText(spocitej(c, n, VYCHOZI_SAZBY, PRIBALENE))
  expect(v()).toMatch(/^CZK \d+\.00$/)
  expect(v({ ...N, limity: { ...N.limity, cz: '1000' } })).not.toBe(v())
})
it('hledání projde všechny údaje a slova v libovolném pořadí', () => {
  const c = cesta(); c.jmeno = 'Jiří Dvořák'; c.cislo = '2026/087'
  for (const q of ['', 'dvorak', 'zdar jiri', '087', 'cesko']) expect(odpovida(c, '', q), q).toBe(true)
  expect(odpovida(c, '', 'dvorak brno')).toBe(false)
})
it('přehled má částky jen u úplných cest a každý řádek stejně sloupců', () => {
  const a = cesta(), b = novaCesta(N); a.zaloha = { castka: '100', mena: 'EUR', datum: '2026-03-01' }
  const t = tabulka([a, b].map(c => ({ c, v: spocitej(c, N, VYCHOZI_SAZBY, PRIBALENE), stat: '' })))
  for (const r of t.radky) expect(r.length).toBe(t.hlavicky.length)
  expect(t.hlavicky).toContain('K výplatě EUR (minus = vrací)')
  expect(t.radky[0]).toContainEqual({ cislo: '-100.00' })
  expect(t.radky[1].at(-1)).toContain('Neúplná')
})
it('sešit má správné kontrolní součty a text nikdy není vzorec', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  const t = new TextDecoder().decode(sesit('Cesty', ['A'], [['=1+1 <&"'], [{ cislo: '12.50' }], [{ datum: '2026-09-14' }]]))
  expect(t).toContain('=1+1 &lt;&amp;&quot;</t>'); expect(t).not.toContain('<f>')
  expect(t).toContain('<v>12.5</v>'); expect(t).toContain('<v>46279</v>')
})
it('částka nad limitem je napsaná česky a u pole se neopakuje', () => {
  const c = cesta(); c.vydaje = [hotel({ castka: '6900', noci: '3' })]
  const z = spocitej(c, N, VYCHOZI_SAZBY, PRIBALENE).zpravy
  expect(z.find(x => x.limit)).toMatchObject({ uPole: true, text: expect.stringContaining('2\u00a0400,00\u00a0Kč') })
  expect(z.find(x => x.text.startsWith('Počet nocí'))?.uPole).toBe(true)
})
it('návrat se předvyplní z odjezdu zpět a délky cesty tam, zadaný se nemění', () => {
  const c = cesta(); c.konec.cas = cas('', '')
  dopocitej(c, N); expect(c.konec.cas).toEqual({ d: '2026-03-05', t: '18:00', auto: true, podleTam: true })
  c.zpet.cas.t = '22:30'; dopocitej(c, N); expect(c.konec.cas).toMatchObject({ d: '2026-03-06', t: '01:30' })
  c.cil.cas.t = '10:00'; dopocitej(c, N); expect(c.konec.cas.t).toBe('02:30')
  const s = prazdnyStav(); s.cesty = [c]; expect(precti(JSON.stringify(s))!.cesty[0].konec.cas.podleTam).toBe(true)
  c.konec.cas = cas('2026-03-06', '05:00'); dopocitej(c, N); expect(c.konec.cas).toEqual(cas('2026-03-06', '05:00'))
  // Nepotvrzený příjezd do cíle nebo čas zadaný na cestě zpět odhad nedovolí.
  const d = cesta(); d.konec.cas = cas('', ''); d.cil.cas.auto = true; dopocitej(d, N); expect(d.konec.cas.t).toBe('')
  delete d.cil.cas.auto; d.zahranicni = true; d.hraniceZpet[0] = { ...d.hraniceZpet[0], odhad: false, cas: cas('2026-03-05', '17:00') }; dopocitej(d, N); expect(d.konec.cas.t).toBe('')
})
