import { describe, expect, it } from 'vitest'
import { kde, podezreleRychle, vzdalenost, znamyStat } from '../src/vypocet/doba'
import { zkontroluj } from '../src/vypocet/kontrola'
import { novaCesta, VYCHOZI_NASTAVENI as N } from '../src/vypocet/nova'
import { seznamStatu, VYCHOZI_SAZBY } from '../src/vypocet/sazby'
import { CESKO, STATY } from '../src/data/mista'
import type { Cas, Cesta } from '../src/vypocet/typy'

const t = (s: string): Cas => ({ d: s.slice(0, 10), t: s.slice(11) })
function cesta(odjezd: string, prijezd: string, zpet: string, konec: string, x: Partial<Cesta> = {}, odkud = 'Praha', kam = 'Brno'): Cesta {
  return { ...novaCesta(N), start: { misto: odkud, cas: t(`2027-03-02T${odjezd}`) }, cil: { misto: kam, cas: t(`2027-03-02T${prijezd}`) }, zpet: { misto: kam, cas: t(`2027-03-02T${zpet}`) }, konec: { misto: odkud, cas: t(`2027-03-02T${konec}`) }, ...x }
}
const km = (a: string, mA: string, b: string, mB: string) => vzdalenost(kde(a, mA), kde(b, mB))!

describe('odhad doby cesty', () => {
  it('zná souřadnice všech států ze sazeb', () => {
    expect(seznamStatu(VYCHOZI_SAZBY).map(s => s.id).filter(id => id !== 'ostatni' && !znamyStat(id))).toEqual([])
  })
  it('souřadnice jsou v mezích a vzdálenosti dávají smysl', () => {
    for (const x of `${CESKO} ${STATY}`.match(/-?\d+\.\d+,-?\d+\.\d+/g)!) {
      const [s, d] = x.split(',').map(Number)
      expect(Math.abs(s) <= 90 && Math.abs(d) <= 180, x).toBe(true)
    }
    expect(km('cz', 'Praha', 'cz', 'Brno')).toBeCloseTo(185, -1)
    expect(km('cz', 'Praha', 'velka-britanie', 'London')).toBeCloseTo(1035, -2)
    expect(km('cz', 'Praha', 'nemecko', 'Kolín nad Rýnem')).toBeGreaterThan(500)
    expect(kde('cz', 'Horní Dolní')).toEqual([])
  })
  it('běžná cesta nevaruje, poloviční čas ano', () => {
    expect(podezreleRychle(cesta('08:00', '10:00', '15:00', '17:00'))).toEqual([])
    expect(podezreleRychle(cesta('08:00', '09:05', '15:00', '17:00'))).toEqual([])
    expect(podezreleRychle(cesta('08:00', '08:30', '15:00', '17:00'))).toEqual([{ pole: 'cil', text: 'Cesta tam trvá jen 30 min, ale na zhruba 230 km je potřeba aspoň 2 h 5 min. Zkontrolujte časy a místa.' }])
    expect(podezreleRychle(cesta('08:00', '10:00', '15:00', '15:20')).map(x => x.pole)).toEqual(['konec'])
  })
  it('neznámé a předvyplněné údaje se nehlídají', () => {
    expect(podezreleRychle(cesta('08:00', '08:10', '15:00', '15:10', {}, 'Horní Dolní', 'Brno'))).toEqual([])
    const c = cesta('08:00', '08:00', '15:00', '17:00')
    c.cil.cas.auto = true
    expect(podezreleRychle(c)).toEqual([])
  })
  it('kilometry autem proti času, i pro neznámá místa', () => {
    const auto = (datum: string) => ({ ...novaCesta(N).auto, pouzito: true, spotreba: '5', jizdy: [{ id: 'a', datum, popis: '', km: '300', kmZahr: '' }, { id: 'b', datum, popis: '', km: '300', kmZahr: '' }] })
    expect(podezreleRychle(cesta('08:00', '09:00', '15:00', '16:00', { auto: auto('2027-03-02') }, 'Horní', 'Dolní'))).toEqual([{ pole: 'jizda-a', text: 'Na 600 km autem je potřeba aspoň 5 h 25 min, ale cesta tam a zpět trvá dohromady jen 2 h. Zkontrolujte časy a kilometry.' }])
    expect(podezreleRychle(cesta('08:00', '11:00', '14:00', '17:00', { auto: auto('2027-03-02') }, 'Horní', 'Dolní'))).toEqual([])
  })
  it('let, i s jiným pásmem v českém čase', () => {
    const let_ = (prilet: string) => cesta('06:00', '20:00', '21:00', '23:59', { zahranicni: true, cilStat: 'velka-britanie', dopravaTam: 'letadlo', letyTam: [{ id: 'l', stat: '', odlet: t('2027-03-02T10:00'), prilet: t(`2027-03-02T${prilet}`) }] }, 'Praha', 'London')
    const lety = (c: Cesta) => podezreleRychle(c).filter(x => x.pole.startsWith('let-'))
    expect(lety(let_('12:00'))).toEqual([])
    expect(lety(let_('10:30'))[0]).toEqual({ pole: 'let-l', text: 'Let trvá jen 30 min, ale na zhruba 930 km je potřeba aspoň 1 h 40 min. Zkontrolujte časy a místa.' })
  })
  it('záporná doba je chyba, ne varování', () => {
    const z = zkontroluj(cesta('10:00', '09:00', '15:00', '17:00'), N).filter(x => x.pole === 'cil')
    expect(z).toEqual([{ pole: 'cil', chyba: true, text: 'Příjezd do cíle nemůže být dřív než odjezd na cestu.' }])
  })
})
