import { expect, it } from 'vitest'
import { precti } from '../src/uloziste/uloziste'
import { dopocitej } from '../src/vypocet/dopocet'
import { navaz, zmenDopravuTam } from '../src/vypocet/navaznost'
import { novaCesta, VYCHOZI_NASTAVENI as N } from '../src/vypocet/nova'
import { casy, naMistni, pasmaCesty, srovnejPasma } from '../src/vypocet/pasma'
import type { Cas, Cesta, Doprava } from '../src/vypocet/typy'

const cas = (d: string, t: string, x: Partial<Cas> = {}): Cas => ({ d, t, ...x })
const DOPRAVA: Doprava[] = ['auto', 'vlak', 'autobus', 'letadlo']
/** Totéž, co dělá aplikace po každé úpravě. */
function uprav(c: Cesta, f: () => void) { const p = pasmaCesty(c, true); f(); for (const k of srovnejPasma(p, c)) navaz(c, k, N); dopocitej(c, N) }

it('doprava zpět kopíruje cestu tam, jen dokud ji uživatel nevybere', () => {
  const c = novaCesta(N)
  zmenDopravuTam(c, 'letadlo', N); expect(c.dopravaZpet).toBe('letadlo')
  c.zpetRucne = true
  for (const d of DOPRAVA) { zmenDopravuTam(c, d, N); expect(c.dopravaZpet).toBe('letadlo'); expect(c.dopravaTam).toBe(d) }
})
it('doprava zpět se nezmění ani po vyplnění údajů o cestě zpět', () => {
  const zmeny: ((c: Cesta) => void)[] = [c => { c.konec.cas = cas('2026-03-05', '') }, c => { c.zpet.cas = cas('2026-03-05', '10:00') }, c => { c.letyZpet[0].odlet = cas('2026-03-05', '10:00') }, c => { c.letyZpet.unshift({ ...c.letyZpet[0], id: 'x' }) }]
  for (const f of zmeny) { const c = novaCesta(N); c.zahranicni = true; zmenDopravuTam(c, 'letadlo', N); f(c); zmenDopravuTam(c, 'auto', N); expect(c.dopravaZpet).toBe('letadlo') }
  const c = novaCesta(N); c.zpet.cas = cas('2026-03-05', '10:00', { auto: true }); zmenDopravuTam(c, 'vlak', N); expect(c.dopravaZpet).toBe('vlak')
})
it('starší cesta a cesta z odkazu mají dopravu zpět pevnou', () => {
  const { zpetRucne: _, ...x } = novaCesta(N)
  expect(precti(JSON.stringify({ verze: 1, cesty: [x] }))!.cesty[0].zpetRucne).toBe(true)
  expect(precti(JSON.stringify({ verze: 1, cesty: [novaCesta(N)] }))!.cesty[0].zpetRucne).toBe(false)
})
it('žádná jiná úprava nezmění vyplněné časy, města, kilometry, noci ani dopravu zpět', () => {
  let s = 7; const nahodne = (n: number) => (s = s * 48271 % 2147483647) % n
  const STATY = ['spojene-staty-americke', 'velka-britanie', 'nemecko', 'japonsko', 'kanada', 'Vlastní', '']
  for (let pokus = 0; pokus < 150; pokus++) {
    const c = novaCesta(N); c.zahranicni = true; c.cilStat = 'spojene-staty-americke'; zmenDopravuTam(c, 'letadlo', N); c.zpetRucne = true
    c.letyTam.unshift({ id: 'p', stat: 'spojene-staty-americke', odlet: cas('', ''), prilet: cas('', '') })
    casy(c).forEach((x, i) => { if (nahodne(2)) x.nastav(cas(`2026-05-${10 + i}`, `${10 + i}:17`, x.stat === 'cz' ? {} : { zona: 'America/Chicago' })) })
    c.auto.jizdy = [{ id: 'a', datum: '2026-05-10', popis: '', km: '10', kmZahr: '' }, { id: 'b', datum: '2026-05-11', popis: '', km: '33', kmZahr: '5' }]
    c.vydaje = [{ id: 'h', druh: 'ubytovani', popis: '', datum: '', castka: '1', mena: 'USD', zaPreruseni: '', noci: '2', oblast: 'svet', souhlas: false, souhlasil: '' }]
    const lety = () => Object.fromEntries(['start', 'cil', 'zpet', 'konec'].map(k => [k, c[k as 'start'].cas]).concat([...c.letyTam, ...c.letyZpet].flatMap(l => [[`${l.id}-odlet`, l.odlet], [`${l.id}-prilet`, l.prilet]]))) as Record<string, Cas>
    const vyplnene = new Set(Object.entries(lety()).filter(([, x]) => x.d && !x.auto).map(([k]) => k))
    /** Čísla, která uživatel vidí v poli. */
    const vidi = () => { const p = pasmaCesty(c, true); return Object.fromEntries(Object.entries(lety()).filter(([k]) => vyplnene.has(k) && p.has(k)).map(([k, x]) => { const z = p.get(k)!.zona, m = z ? naMistni(x, z) : x; return [k, `${m.d} ${m.t}`] })) }
    const pred = vidi(), pevne = JSON.stringify([c.dopravaZpet, c.auto.jizdy, c.vydaje])
    for (let i = 0; i < 12; i++) {
      const volne = casy(c).filter(x => !vyplnene.has(x.klic))
      uprav(c, () => {
        const a = nahodne(4), x = volne[nahodne(volne.length || 1)]
        if (a === 0) zmenDopravuTam(c, DOPRAVA[nahodne(4)], N)
        else if (a === 1) c.cilStat = STATY[nahodne(STATY.length)]
        else if (a === 2 && x) { x.nastav({ ...x.cas, zona: 'America/Los_Angeles' }) }
        else if (x) { x.nastav(cas('2026-05-12', '12:00', { auto: true })); navaz(c, x.klic, N) }
      })
      const ted = vidi()
      for (const k of Object.keys(ted)) if (pred[k]) expect(ted[k], k).toBe(pred[k])
      expect(JSON.stringify([c.dopravaZpet, c.auto.jizdy, c.vydaje])).toBe(pevne)
    }
  }
})
