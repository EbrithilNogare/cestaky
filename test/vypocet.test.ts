import { describe, expect, it } from 'vitest'
import kurzy2026 from '../src/data/kurzy2026.txt?raw'
import { autoCelkem, spocitej } from '../src/vypocet/cesta'
import { dohromadyKc, duvody } from '../src/ui/Vysledek'
import { zminky } from '../src/ui/Predpisy'
import { ctiRocni, ctiVlozeny, volno } from '../src/vypocet/meny'
import { kopieCesty, novaCesta, novaHranice, noveId, VYCHOZI_NASTAVENI } from '../src/vypocet/nova'
import { sazbaKeDni, sazbaStatu, seznamStatu, VYCHOZI_SAZBY as S, zkontrolujSazby } from '../src/vypocet/sazby'
import { pasmoCR, pasmoZahr } from '../src/vypocet/stravne'
import { zl, naCislo } from '../src/vypocet/zlomek'
import type { Cas, Cesta, Jidla, Nastaveni } from '../src/vypocet/typy'

const L = ctiRocni(kurzy2026)
const N = VYCHOZI_NASTAVENI
const t = (s: string): Cas => ({ d: s.slice(0, 10), t: s.slice(11) })
const eur = (d: string) => ({ EUR: { kurz: '24,50', mnozstvi: '1', datum: d.slice(0, 10) } })
function tuz(od: string, ko: string, jidla: Record<string, Jidla> = {}): Cesta {
  const c = novaCesta(N)
  return { ...c, start: { misto: 'Praha', cas: t(od) }, cil: { misto: 'Brno', cas: t(od) }, zpet: { misto: 'Brno', cas: t(ko) }, konec: { misto: 'Praha', cas: t(ko) }, jidla }
}
/** hranice: [čas, stát] tam a zpět */
function zem(od: string, ko: string, stat: string, tam: [string, string][], zpet: [string, string][], x: Partial<Cesta> = {}): Cesta {
  const h = (a: [string, string][]) => a.map(([k, s]) => ({ ...novaHranice(s), cas: t(k) }))
  return { ...tuz(od, ko), zahranicni: true, cilStat: stat, cil: { misto: 'X', cas: t(tam.at(-1)![0]) }, zpet: { misto: 'X', cas: t(zpet[0][0]) }, hraniceTam: h(tam), hraniceZpet: h(zpet), kurzy: eur(od), ...x }
}
const run = (c: Cesta, n: Nastaveni = N) => { const r = spocitej(c, n, S, L); expect(r.zpravy.filter(z => z.chyba)).toEqual([]); return r }
const mena = (r: ReturnType<typeof run>, m: string) => r.meny.find(x => x.mena === m)?.castka.text() ?? '0.00'
const den = (r: ReturnType<typeof run>) => r.dny.map(d => [d.tuz?.castka.text() ?? '0', d.zahr?.castka.text() ?? '0'])
const O = { o: true }, SN = { s: true }, VSE = { s: true, o: true, v: true }

describe('příklady z plánu', () => {
  it('A', () => expect(mena(run(tuz('2027-03-02T08:00', '2027-03-02T17:00', { '2027-03-02': O })), 'CZK')).toBe('48.60'))
  it('B', () => expect(mena(run(tuz('2027-03-02T20:00', '2027-03-03T04:00')), 'CZK')).toBe('162.00'))
  it('C', () => {
    const r = run(tuz('2027-03-02T10:00', '2027-03-04T15:00', { '2027-03-03': SN, '2027-03-04': SN }))
    expect(den(r).map(x => x[0])).toEqual(['245.00', '288.75', '159.25']); expect(mena(r, 'CZK')).toBe('693.00')
  })
  it('D', () => {
    const c = zem('2027-03-02T06:00', '2027-03-04T20:00', 'italie', [['2027-03-02T10:00', '']], [['2027-03-04T18:00', 'cz']], {
      dopravaTam: 'letadlo', dopravaZpet: 'letadlo', cil: { misto: 'Řím', cas: t('2027-03-02T12:00') }, zpet: { misto: 'Řím', cas: t('2027-03-04T14:00') },
      letyTam: [{ id: 'a', stat: '', odlet: t('2027-03-02T10:00'), prilet: t('2027-03-02T12:00') }], letyZpet: [{ id: 'b', stat: 'cz', odlet: t('2027-03-04T16:00'), prilet: t('2027-03-04T18:00') }],
    })
    const r = run(c); expect(den(r)).toEqual([['0', '36.67'], ['0', '55.00'], ['0', '36.67']]); expect(mena(r, 'EUR')).toBe('128.33')
  })
  const e = zem('2027-03-02T12:00', '2027-03-04T20:00', 'italie', [['2027-03-02T14:00', 'rakousko'], ['2027-03-02T20:00', '']], [['2027-03-04T18:00', 'cz']])
  it('E zákon', () => expect(den(run(e))[0]).toEqual(['0', '15.00']))
  it('E firma', () => { const r = run(e, { ...N, tranzitCil: true }); expect(den(r)[0]).toEqual(['0', '18.33']); expect(r.podleZakona?.[0].castka.text()).toBe('106.67') })
  const smiseny = (hod: string) => den(run(zem('2027-03-02T06:00', '2027-03-02T' + hod, 'rakousko', [['2027-03-02T12:00', '']], [[`2027-03-02T${String(+hod.slice(0, 2) - 3).padStart(2, '0')}:00`, 'cz']])))[0]
  it('F1', () => expect(smiseny('19:00')).toEqual(['245.00', '0']))
  it('F2', () => expect(smiseny('21:00')).toEqual(['162.00', '15.00']))
  it('G', () => {
    const c = zem('2027-03-03T22:00', '2027-03-10T03:00', 'italie', [['2027-03-04T00:00', '']], [['2027-03-10T00:00', 'cz']], { preruseni: [{ id: 'p', od: t('2027-03-05T17:00'), do: t('2027-03-08T08:00'), duvod: '' }] })
    const d = den(run(c)).slice(2, 6).map(x => x[1]); expect(d).toEqual(['36.67', '0', '0', '36.67'])
  })
  it('H', () => {
    const c = zem('2027-03-02T09:00', '2027-03-04T15:00', 'italie', [['2027-03-02T10:00', '']], [['2027-03-04T10:00', 'cz']], { jidla: { '2027-03-02': VSE, '2027-03-03': VSE, '2027-03-04': { s: true, o: true } } })
    expect(den(run(c)).map(x => x[1])).toEqual(['0.00', '13.75', '0.00'])
  })
  const auto = (d: string) => { const c = tuz(d + 'T08:00', d + 'T12:00'); c.auto = { ...c.auto, pouzito: true, spotreba: '6,5', jizdy: [{ id: 'j', datum: d, popis: '', km: '400', kmZahr: '' }] }; const r = run(c); return [mena(r, 'CZK'), r.vyplata[0].castka!.text(0)] }
  it('I', () => expect(auto('2027-03-02')).toEqual(['3432.20', '3433']))
  it('J', () => expect(den(run(zem('2027-03-02T08:00', '2027-03-02T16:45', 'rakousko', [['2027-03-02T12:00', '']], [['2027-03-02T12:45', 'cz']])))[0]).toEqual(['162.00', '0']))
  it('K', () => expect(mena(run(tuz('2026-11-10T08:00', '2026-11-10T17:00', { '2026-11-10': O })), 'CZK')).toBe('46.50'))
  it('L', () => expect(mena(run(tuz('2026-12-30T10:00', '2027-01-02T15:00')), 'CZK')).toBe('1236.00'))
  it('M', () => {
    const r = run(zem('2026-12-30T08:00', '2027-01-02T18:00', 'slovensko', [['2026-12-30T10:00', '']], [['2027-01-02T16:00', 'cz']]))
    expect(den(r).map(x => x[1])).toEqual(['26.67', '40.00', '45.00', '30.00']); expect(mena(r, 'EUR')).toBe('141.67')
  })
  it('N', () => { expect(auto('2026-09-20')).toEqual(['3262.20', '3263']); expect(auto('2026-10-20')).toEqual(['3446.80', '3447']) })
})

describe('hranice pásem', () => {
  it('tuzemské', () => expect([299, 300, 720, 721, 1080, 1081].map(pasmoCR)).toEqual([null, 0, 0, 1, 1, 2]))
  it('zahraniční', () => expect([59, 60, 720, 721, 1080, 1081].map(m => pasmoZahr(m, 0))).toEqual([null, 0, 0, 1, 1, 2]))
  it('smíšený den', () => expect([[300, 300], [301, 300], [300, 299]].map(([z, c]) => pasmoZahr(z, c))).toEqual([null, 0, 0]))
})

describe('sazby', () => {
  it('přelomy období', () => expect(['2026-05-31', '2026-06-01', '2026-09-30', '2026-10-01', '2026-12-31', '2027-01-01'].map(d => { const p = sazbaKeDni(S, 'phm_kc', d); return [p.ba95, p.nafta] }))
    .toEqual([['34.70', '34.10'], ['34.70', '44.50'], ['34.70', '44.50'], ['41.80', '44.50'], ['41.80', '44.50'], ['39.70', '44.90']]))
  it('chybějící rok zastaví výpočet', () => { for (const y of ['2025', '2028']) { const r = spocitej(tuz(y + '-03-02T08:00', y + '-03-02T17:00'), N, S, L); expect(r.zpravy.some(z => z.chyba && /nemá sazby/.test(z.text))).toBe(true); expect(r.celkemKc).toBeNull() } })
  it('území mění zařazení', () => {
    const f = (i: string, d: string) => { const x = sazbaStatu(S, i, d); return `${x.sazba} ${x.mena}` }
    expect([f('gibraltar', '2026-12-31'), f('gibraltar', '2027-01-01'), f('portoriko', '2026-05-01'), f('portoriko', '2027-05-01'), f('australie', '2026-05-01'), f('ostatni', '2026-05-01')]).toEqual(['40 EUR', '50 GBP', '60 USD', '70 USD', '70 USD', '35 EUR'])
    expect(seznamStatu(S).length).toBeGreaterThan(200)
  })
  it('kontrola souboru', () => { expect(zkontrolujSazby(S)).toBeNull(); const x = structuredClone(S); x.phm_kc.splice(1, 1); expect(zkontrolujSazby(x)).toMatch(/chybí dny/); expect(zkontrolujSazby({})).toBeTruthy() })
})

describe('měny a zaokrouhlení', () => {
  it('kurz přes víkend a svátky, ale ne přes chybějící den', () => {
    expect(volno('2027-03-26')).toBe(true); expect(volno('2027-03-29')).toBe(true); expect(volno('2027-03-30')).toBe(false)
    const v = { id: 'v', druh: 'vedlejsi' as const, popis: '', datum: '', castka: '1000', mena: 'HUF', zaPreruseni: '', noci: '', oblast: '' as const, souhlas: false, souhlasil: '' }
    const c = (d: string) => ({ ...tuz(d + 'T08:00', d + 'T09:00'), vydaje: [v] })
    const r = run(c('2026-12-20')); expect(r.meny[0].kurz?.datum).toBe('2026-12-18'); expect(r.celkemKc!.text()).toBe('66.99'); expect(r.vyplata.map(x => [x.mena, x.castka!.text(0)])).toEqual([['CZK', '67']])
    expect(run(c('2027-03-02')).celkemKc).toBeNull()
  })
  it('vždy kurz ČNB: počátek cesty, nebo den zálohy', () => {
    const c = zem('2026-12-15T08:00', '2026-12-16T20:00', 'rakousko', [['2026-12-15T10:00', '']], [['2026-12-16T18:00', 'cz']], { kurzy: { EUR: { kurz: '99', mnozstvi: '1', datum: '2026-12-15' } } })
    const k = (x: Cesta) => { const r = run(x), e = r.meny.find(m => m.mena === 'EUR')!.kurz!; return [e.datum, e.hodnota, e.rucni, r.duvodKurzu] }
    expect(k(c)).toEqual(['2026-12-15', L['2026-12-15'].EUR[1], false, 'počátek cesty'])
    expect(k({ ...c, zaloha: { castka: '1000', mena: 'CZK', datum: '2026-12-06' } })).toEqual(['2026-12-04', L['2026-12-04'].EUR[1], false, 'den vyplacení zálohy'])
  })
  it('ručně opsaný kurz neplatí po změně data', () => {
    const c = zem('2027-03-02T08:00', '2027-03-03T20:00', 'rakousko', [['2027-03-02T10:00', '']], [['2027-03-03T18:00', 'cz']])
    expect(run(c).celkemKc).not.toBeNull(); expect(run({ ...c, zaloha: { castka: '10', mena: 'EUR', datum: '2027-03-01' } }).celkemKc).toBeNull()
  })
  it('dopočet stravného obsahuje sazbu, krácení, kurz i datum', () => {
    const r = run(zem('2026-12-15T08:00', '2026-12-17T20:00', 'italie', [['2026-12-15T10:00', '']], [['2026-12-17T18:00', 'cz']], { jidla: { '2026-12-17': SN } }))
    expect(duvody(r.dny[2], s => s, r)[0].vypocet[0].replace(/\u00a0/g, ' ')).toBe('55 EUR × 2/3 × (100 % − 1 × 35 %) = 23,83 EUR')
    expect([r.meny[0].kurz!.datum, r.meny[0].kurz!.hodnota]).toEqual(['2026-12-15', L['2026-12-15'].EUR[1]])
    expect(run(tuz('2027-03-02T08:00', '2027-03-02T09:00')).stravne.tuz.text()).toBe('0.00')
  })
  it('vložený lístek', () => { const l = ctiVlozeny('02.03.2027 #42\nzemě|měna|množství|kód|kurz\nEMU|euro|1|EUR|24,500\nMaďarsko|forint|100|HUF|6,699')!; expect(l['2027-03-02']).toEqual({ EUR: ['1', '24,500'], HUF: ['100', '6,699'] }); expect(ctiVlozeny('nic')).toBeNull() })
  it('záloha a přeplatek', () => { const c = tuz('2027-03-02T08:00', '2027-03-02T17:00'); c.zaloha = { castka: '200,50', mena: 'CZK', datum: '2027-03-01' }; expect(run(c).vyplata[0].castka!.text(0)).toBe('-39') })
  it('čísla', () => { expect(zl('1 234,5').text()).toBe('1234.50'); expect(naCislo('12a')).toBeNull(); expect(zl('-0.5').nahoru().text(0)).toBe('0'); expect(zl('-0.001').text()).toBe('0.00') })
})

describe('výplata podle měn', () => {
  const v = (castka: string, mena: string) => ({ id: castka + mena, druh: 'vedlejsi' as const, popis: '', datum: '', castka, mena, zaPreruseni: '', noci: '', oblast: '' as const, souhlas: false, souhlasil: '' })
  const usa = (x: Partial<Cesta>) => { const r = run(zem('2026-12-15T08:00', '2026-12-16T20:00', 'spojene-staty-americke', [['2026-12-15T10:00', '']], [['2026-12-16T18:00', 'cz']], x)); return { r, v: Object.fromEntries(r.vyplata.map(x => [x.mena, x.castka?.text() ?? null])) } }
  // Stravné 2 × 70 × 2/3 = 93,33 USD.
  it('letenka v Kč a výdaje v USD zůstanou zvlášť', () => expect(usa({ vydaje: [v('25000', 'CZK'), v('100', 'USD')] }).v).toEqual({ CZK: '25000.00', USD: '193.33' }))
  it('šest měn se zachová', () => expect(usa({ vydaje: ['CZK', 'EUR', 'GBP', 'CHF', 'NOK'].map(m => v('10', m)) }).v).toEqual({ CZK: '10.00', EUR: '10.00', USD: '93.33', GBP: '10.00', CHF: '10.00', NOK: '10.00' }))
  it('ostatní se přičtou ke korunám', () => {
    const h = zl('10000').krat(zl(L['2026-12-15'].HUF[1])).deleno(zl(100)).plus(zl(500)).nahoru().text()
    expect(usa({ vydaje: [v('500', 'CZK'), v('10000', 'HUF')] }).v).toEqual({ CZK: h, USD: '93.33' })
  })
  it('zachovaná měna kurz nepotřebuje, ostatní ano', () => {
    const c = (m: string) => run({ ...zem('2027-03-02T08:00', '2027-03-03T20:00', 'rakousko', [['2027-03-02T10:00', '']], [['2027-03-03T18:00', 'cz']]), kurzy: {}, vydaje: [v('10', m)] })
    expect(c('EUR').vyplata.every(x => x.castka)).toBe(true); expect(c('EUR').potrebneMeny).toEqual([])
    expect(c('HUF').vyplata.map(x => [x.mena, !!x.castka])).toEqual([['CZK', false], ['EUR', true]]); expect(c('HUF').potrebneMeny).toEqual(['HUF'])
  })
  it('záloha se odečte ve své měně', () => {
    expect(usa({ vydaje: [v('500', 'CZK')], zaloha: { castka: '200', mena: 'USD', datum: '2026-12-14' } }).v).toEqual({ CZK: '500.00', USD: '-106.67' })
    expect(usa({ zaloha: { castka: '100', mena: 'EUR', datum: '2026-12-14' } }).v).toEqual({ EUR: '-100.00', USD: '93.33' })
  })
})

describe('limit ubytování', () => {
  const v = (castka: string, mena: string, noci = '2') => ({ id: 'h', druh: 'ubytovani' as const, popis: '', datum: '', castka, mena, zaPreruseni: '', noci, oblast: '' as const, souhlas: false, souhlasil: '' })
  const hotel = (c: Cesta) => { const r = spocitej(c, N, S, L), p = r.polozky.find(x => x.skupina === 'ubytovani')!; return [p.castka.text(), p.limit!.limit?.text() ?? null, p.limit!.neproplaceno.text(), !!r.celkemKc] }
  const ven = (stat: string, x: ReturnType<typeof v>) => zem('2026-12-15T08:00', '2026-12-17T20:00', stat, [['2026-12-15T10:00', '']], [['2026-12-17T18:00', 'cz']], { vydaje: [x] })
  it('Česko 1 500 Kč', () => { const c = tuz('2027-03-02T08:00', '2027-03-04T17:00'); expect(hotel({ ...c, vydaje: [v('3000', 'CZK')] })).toEqual(['3000.00', '3000.00', '0.00', true]); expect(hotel({ ...c, vydaje: [v('3400', 'CZK')] })).toEqual(['3000.00', '3000.00', '400.00', true]) })
  it('Evropa 180 EUR, svět 200 EUR', () => { expect(hotel(ven('rakousko', v('400', 'EUR')))).toEqual(['360.00', '360.00', '40.00', true]); expect(hotel(ven('japonsko', v('400', 'EUR')))).toEqual(['400.00', '400.00', '0.00', true]) })
  it('převod do jiné měny kurzem ČNB', () => {
    const k = (m: string) => { const [a, b] = L['2026-12-15'][m]; return zl(b).deleno(zl(a)) }
    expect(hotel(ven('spojene-staty-americke', v('900', 'USD')))[0]).toBe(zl(400).krat(k('EUR')).deleno(k('USD')).text())
    expect(hotel(ven('madarsko', v('900000', 'HUF')))[0]).toBe(zl(360).krat(k('EUR')).deleno(k('HUF')).text())
  })
  it('bez kurzu se celkem neuzavře', () => { const c = zem('2027-03-02T08:00', '2027-03-04T20:00', 'polsko', [['2027-03-02T10:00', '']], [['2027-03-04T18:00', 'cz']], { vydaje: [v('5000', 'CZK')], kurzy: {} }); const r = spocitej(c, N, S, L); expect(r.celkemKc).toBeNull(); expect(r.potrebneMeny).toContain('EUR') })
  it('nad limit upozorní, celé se uzná jen se jménem nadřízeného', () => {
    const f = (x: object) => { const r = run({ ...tuz('2027-03-02T08:00', '2027-03-04T17:00'), vydaje: [{ ...v('3400', 'CZK'), ...x }] }); return [r.polozky.find(p => p.skupina === 'ubytovani')!.castka.text(), r.zpravy.filter(z => z.limit).length] }
    expect([f({}), f({ souhlas: true }), f({ souhlas: true, souhlasil: 'Dvořák' }), f({ castka: '3000' })]).toEqual([['3000.00', 1], ['3000.00', 1], ['3400.00', 0], ['3000.00', 0]])
    expect(kopieCesty({ ...tuz('2027-03-02T08:00', '2027-03-04T17:00'), vydaje: [{ ...v('1', 'CZK'), souhlas: true, souhlasil: 'D' }] }).vydaje[0].souhlas).toBe(false)
  })
  it('počet nocí je povinný', () => expect(spocitej({ ...tuz('2027-03-02T08:00', '2027-03-04T17:00'), vydaje: [v('1', 'CZK', '')] }, N, S, L).zpravy.some(z => z.chyba && /nocí/.test(z.text))).toBe(true))
})

describe('kapesné', () => {
  const c = (x: Partial<Cesta['kapesne']> = {}, y: Partial<Cesta> = {}) => zem('2027-03-02T12:00', '2027-03-04T20:00', 'italie', [['2027-03-02T14:00', 'rakousko'], ['2027-03-02T20:00', '']], [['2027-03-04T18:00', 'cz']],
    { kapesne: { schvaleno: true, schvalil: 'Novák', procento: '40', staty: {}, ...x }, ...y })
  const kap = (x: Cesta) => run(x).polozky.find(p => p.skupina === 'kapesne')?.castka.text() ?? null
  // Stravné před krácením: 15 + 55 + 36,67 = 106,67 EUR.
  it('všechna procenta', () => expect(['40', '30', '20', '12', '10', '6'].map(p => kap(c({ procento: p })))).toEqual(['42.67', '32.00', '21.33', '12.80', '10.67', '6.40']))
  it('vlastní procento cesty i státu', () => {
    expect([kap(c({ procento: '2' })), kap(c({ procento: '5' })), kap(c({ procento: '2,5' })), kap(c({ procento: '2', staty: { italie: '5' } }))]).toEqual(['2.13', '5.33', '2.67', '4.88'])
    const chyby = (x: Partial<Cesta['kapesne']>) => spocitej(c(x), N, S, L).zpravy.filter(z => z.chyba).map(z => z.pole)
    expect([chyby({ procento: '41' }), chyby({ procento: '0' }), chyby({ procento: 'abc' }), chyby({ staty: { italie: '-1' } })]).toEqual([['kapesne-procento'], ['kapesne-procento'], ['kapesne-procento'], ['kapesne-stat-italie']])
  })
  it('bez schválení se nevyplatí', () => expect(kap(c({ schvaleno: false }))).toBeNull())
  it('jídla zdarma ho nesnižují', () => expect(kap(c({}, { jidla: { '2027-03-03': VSE } }))).toBe('42.67'))
  it('jiné procento pro stát', () => { expect(kap(c({ staty: { rakousko: '10' } }))).toBe('38.17'); expect(kap(c({ staty: { rakousko: '0' } }))).toBe('36.67') })
  it('schválení musí být úplné', () => {
    const chyby = (x: Partial<Cesta['kapesne']>) => spocitej(c(x), N, S, L).zpravy.filter(z => z.chyba).map(z => z.pole)
    expect([chyby({ schvalil: ' ' }), chyby({ procento: '' }), chyby({})]).toEqual([['kapesne-schvalil'], ['kapesne-procento'], []])
  })
  it('tuzemská cesta ho nemá a kopie nepřebírá schválení', () => { expect(kap({ ...tuz('2027-03-02T08:00', '2027-03-02T17:00'), kapesne: c().kapesne })).toBeNull(); expect(kopieCesty(c()).kapesne.schvaleno).toBe(false); expect(kopieCesty({ ...c(), cislo: '12' }).cislo).toBe('') })
})

describe('další pravidla', () => {
  it('upozorní na chybějící průjezd', () => {
    const f = (stat: string) => run(zem('2027-03-02T08:00', '2027-03-04T20:00', stat, [['2027-03-02T10:00', '']], [['2027-03-04T18:00', 'cz']])).zpravy.filter(z => /nesousedí/.test(z.text)).length
    expect([f('italie'), f('rakousko')]).toEqual([2, 0])
  })
  it('nesprávné pořadí časů je chyba', () => expect(spocitej(tuz('2027-03-02T08:00', '2027-03-01T08:00'), N, S, L).zpravy.some(z => z.chyba)).toBe(true))
  it('přestup se počítá státu přestupu', () => {
    const c = zem('2027-03-02T06:00', '2027-03-04T20:00', 'spojene-staty-americke', [['2027-03-02T10:00', '']], [['2027-03-04T18:00', 'cz']], {
      dopravaTam: 'letadlo', cil: { misto: 'NY', cas: t('2027-03-03T02:00') }, letyTam: [{ id: 'a', stat: 'francie', odlet: t('2027-03-02T08:00'), prilet: t('2027-03-02T10:00') }, { id: 'b', stat: '', odlet: t('2027-03-02T17:00'), prilet: t('2027-03-03T01:00') }],
    })
    const d = run({ ...c, kurzy: { ...eur('2027-03-02'), USD: { kurz: '22', mnozstvi: '1', datum: '2027-03-02' } } }).dny; expect(d[0].zahr!.stat).toBe('francie'); expect(d[1].zahr!.stat).toBe('spojene-staty-americke')
  })
  it('firemní pravidla: 75 % v celých jednotkách a vlastní krácení', () => {
    const n: Nastaveni = { ...N, firma: [{ id: noveId(), od: '2027-01-01', do: '2027-12-31', stravne: ['180', '', ''], kraceni: ['50', '', ''], procentoZahr: '75', km: '' }] }
    expect(mena(run(tuz('2027-03-02T08:00', '2027-03-02T17:00', { '2027-03-02': O }), n), 'CZK')).toBe('90.00')
    expect(den(run(zem('2027-03-01T22:00', '2027-03-04T02:00', 'italie', [['2027-03-02T00:00', '']], [['2027-03-04T00:00', 'cz']]), n))[1][1]).toBe('42.00')
  })
  it('hotel bez dnů přerušení', () => {
    const c = tuz('2027-03-02T08:00', '2027-03-05T17:00'); c.preruseni = [{ id: 'p', od: t('2027-03-03T08:00'), do: t('2027-03-04T08:00'), duvod: '' }]
    c.vydaje = [{ id: 'h', druh: 'ubytovani', popis: '', datum: '', castka: '3000', mena: 'CZK', zaPreruseni: '1000', noci: '2', oblast: '', souhlas: false, souhlasil: '' }]
    expect(run(c).polozky.find(p => p.skupina === 'ubytovani')!.castka.text()).toBe('2000.00')
  })
})

describe('auto celkem za cestu', () => {
  const jizda = (id: string, datum: string, km: string, kmZahr = '') => ({ id, datum, popis: '', km, kmZahr })
  const text = (c: Cesta) => { const r = run(c); return { r, a: autoCelkem(r.polozky).map(x => [x.druh, x.mnozstvi.text(), ...x.castky.map(y => `${y.castka.text()} ${y.mena}`)]) } }
  it('sečte všechny dny a výplatu nezmění', () => {
    const c = tuz('2027-03-02T08:00', '2027-03-03T12:00')
    c.auto = { ...c.auto, pouzito: true, spotreba: '6,5', jizdy: [jizda('a', '2027-03-02', '400'), jizda('b', '2027-03-03', '100')] }
    const { r, a } = text(c), km = r.polozky.filter(p => p.auto?.druh === 'km'), ph = r.polozky.filter(p => p.auto?.druh === 'palivo')
    expect([km.length, ph.length]).toEqual([2, 2])
    const s = (p: typeof km) => p[0].castka.plus(p[1].castka).text()
    expect(a).toEqual([['km', '500.00', `${s(km)} CZK`], ['palivo', '32.50', `${s(ph)} CZK`]])
    expect(s(ph)).toBe('1290.25') // 32,5 l × 39,70 Kč
    expect(mena(r, 'CZK')).toBe(r.polozky.reduce((x, p) => x.plus(p.castka), zl(0)).text())
  })
  it('palivo v eurech drží měnu a ukáže i přepočet', () => {
    const c = zem('2027-03-02T08:00', '2027-03-03T20:00', 'rakousko', [['2027-03-02T12:00', '']], [['2027-03-03T16:00', 'cz']])
    c.auto = { ...c.auto, pouzito: true, spotreba: '10', dokladyZahr: '2', menaZahr: 'EUR', jizdy: [jizda('a', '2027-03-02', '100', '100'), jizda('b', '2027-03-03', '100', '100')] }
    const { r, a } = text(c)
    expect(a[1]).toEqual(['palivo', '40.00', '794.00 CZK', '40.00 EUR'])
    expect(dohromadyKc(autoCelkem(r.polozky)[1].castky, r)!.replace(/\s/g, ' ')).toContain('1 774,00 Kč') // 794 + 40 × 24,50
  })
  it('bez auta nic', () => expect(text(tuz('2027-03-02T08:00', '2027-03-02T17:00')).a).toEqual([]))
})

describe('vysvětlení částek za auto', () => {
  const polozky = (x: Partial<Cesta['auto']>) => {
    const c = tuz('2026-07-01T08:00', '2026-07-01T20:00')
    c.auto = { ...c.auto, pouzito: true, palivo: 'nafta', spotreba: '5', jizdy: [{ id: 'a', datum: '2026-07-01', popis: '', km: '300', kmZahr: '' }], ...x }
    return run(c).polozky.filter(p => p.auto)
  }
  it('přívěs', () => {
    const [km, ph] = polozky({ prives: true })
    expect([km.detail, km.castka.text()]).toEqual(['300 km × 6,785 Kč', '2035.50'])
    expect(km.rozpis).toEqual(['Sazba 6,785 Kč za km = 5,90 Kč (573/2025 Sb.) + 0,885 Kč, tj. 15 % za přívěs (§ 157 odst. 4 zákoníku práce)'])
    expect(ph.rozpis![0]).toBe('15,00 l = 300 km × 5,00 l na 100 km, spotřeba z technického průkazu (§ 158 odst. 4 zákoníku práce)')
    expect(ph.rozpis![1]).toContain('průměrná cena nafty bez dokladu podle 573/2025 Sb. ve znění 78/2026 Sb.')
  })
  it('bez přívěsu a nákladní s přívěsem', () => {
    expect(polozky({})[0].rozpis).toEqual(['Sazba za km 5,90 Kč (573/2025 Sb., § 157 odst. 4 zákoníku práce)'])
    expect(polozky({ vozidlo: 'nakladni', prives: true })[0].rozpis![0]).toMatch(/^Sazba 13,57 Kč za km = 2 × 5,90 Kč .* \+ 1,77 Kč, tj\. 15 % za přívěs/)
  })
  it('zmínky o předpisech vedou do e-Sbírky', () => {
    const t = '§ 157 odst. 4 zákoníku práce, 573/2025 Sb. ve znění 78/2026 a 175/2026 Sb., 1/3 sazby'
    expect(zminky(t).map(x => x.text).join('')).toBe(t)
    expect(zminky(t).flatMap(x => x.url ? [[x.text, x.url.replace('https://e-sbirka.gov.cz/sb/', '')]] : [])).toEqual([
      ['§ 157 odst. 4 zákoníku práce', '2006/262'], ['573/2025 Sb.', '2025/573'], ['78/2026', '2026/78'], ['175/2026 Sb.', '2026/175'],
    ])
  })
})

describe('jídla mimo dobu cesty jen varují', () => {
  const D = '2027-03-02', K = '2027-03-04'
  const z = (od: string, ko: string, jidla: Record<string, Jidla>, konec = K) => run(tuz(`${D}T${od}`, `${konec}T${ko}`, jidla)).zpravy.filter(x => x.pole === 'jidla').map(x => x.text)
  it('pozdní odjezd', () => {
    expect(z('09:59', '20:00', { [D]: VSE })).toEqual([])
    expect(z('13:00', '20:00', { [D]: VSE })).toEqual(['Odjezd 2. 3. ve 13:00 je až za obvyklou dobou snídaně. Zkontrolujte zaškrtnutá jídla zdarma.'])
    expect(z('15:30', '20:00', { [D]: VSE })[0]).toContain('v 15:30 je až za obvyklou dobou snídaně a oběda.')
    expect(z('22:00', '20:00', { [D]: VSE })[0]).toContain('snídaně, oběda a večeře.')
  })
  it('brzký návrat', () => {
    expect(z('08:00', '17:01', { [K]: VSE })).toEqual([])
    expect(z('08:00', '09:00', { [K]: VSE })).toEqual(['Návrat 4. 3. v 9:00 je ještě před obvyklou dobou oběda a večeře. Zkontrolujte zaškrtnutá jídla zdarma.'])
    expect(z('08:00', '16:00', { [K]: VSE })[0]).toContain('dobou večeře.')
  })
  it('jen zaškrtnutá jídla a krajní dny', () => expect(z('16:00', '09:00', { [D]: { v: true }, '2027-03-03': VSE, [K]: SN })).toEqual([]))
  it('jednodenní cesta hlásí oba konce a výpočet nemění', () => {
    expect(z('12:00', '18:00', { [D]: SN }, D)).toHaveLength(1)
    expect(z('10:30', '16:30', { [D]: VSE }, D)).toHaveLength(2)
    expect(mena(run(tuz('2027-03-02T10:00', '2027-03-04T15:00', { [D]: SN, [K]: { v: true } })), 'CZK')).toBe(mena(run(tuz('2027-03-02T10:00', '2027-03-04T15:00', { [D]: O, [K]: O })), 'CZK'))
  })
})
