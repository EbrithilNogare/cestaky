import { expect, it } from 'vitest'
import { DLOUHY_ODKAZ, prectiOdkaz, vytvorOdkaz, zaklad, zkratka } from '../src/uloziste/odkaz'
import { PRIBALENE } from '../src/uloziste/uloziste'
import { spocitej } from '../src/vypocet/cesta'
import { novaCesta, VYCHOZI_NASTAVENI } from '../src/vypocet/nova'
import { VYCHOZI_SAZBY } from '../src/vypocet/sazby'
import type { Cesta } from '../src/vypocet/typy'

const A = 'https://priklad.cz/'
const hash = (o: string) => o.slice(o.indexOf('#'))
const cas = (d: string, t: string) => ({ d, t })
function plna(): Cesta {
  const c = novaCesta(VYCHOZI_NASTAVENI)
  Object.assign(c, { cislo: '2026/015', jmeno: 'Žluťoučký Kůň', ucel: '', zahranicni: true, cilStat: 'italie', dopravaZpet: 'letadlo' })
  c.start = { misto: 'Praha', cas: cas('2026-03-02', '06:00') }; c.cil = { misto: 'Řím', cas: { ...cas('2026-03-02', '20:00'), auto: true } }
  c.zpet = { misto: 'Řím', cas: cas('2026-03-05', '10:00') }; c.konec = { misto: 'Praha', cas: cas('2026-03-05', '18:00') }
  c.hraniceTam = [{ id: 'h1', stat: 'rakousko', cas: cas('2026-03-02', '09:00'), odhad: false }, { id: 'h2', stat: '', cas: cas('2026-03-02', '13:00'), odhad: false }]
  c.letyZpet = [{ id: 'l', stat: 'cz', odlet: cas('2026-03-05', '12:00'), prilet: cas('2026-03-05', '14:00') }]
  c.preruseni = [{ id: 'p', od: cas('2026-03-03', '10:00'), do: cas('2026-03-03', '15:00'), duvod: 'volno' }]
  c.jidla = { '2026-03-02': { s: true, sKde: 'cz' }, '2026-03-04': { o: true, v: false } }; c.statDne = { '2026-03-02': 'italie' }
  c.vydaje = [{ id: 'v', druh: 'ubytovani', popis: 'Hotel', datum: '2026-03-02', castka: '600', mena: 'EUR', zaPreruseni: '0', noci: '3', oblast: 'evropa', souhlas: true, souhlasil: 'N' }]
  c.auto = { ...c.auto, pouzito: true, spotreba: '6,1', jizdy: [{ id: 'j', datum: '2026-03-02', popis: 'tam', km: '100', kmZahr: '900' }] }
  c.kapesne = { schvaleno: true, schvalil: 'N', procento: '12', staty: { italie: '2,5' } }
  c.zaloha = { castka: '100', mena: 'EUR', datum: '2026-03-01' }; c.kurzy = { HUF: { kurz: '6,1', mnozstvi: '100', datum: '2026-03-01' } }
  return c
}
/** Označení řádků a čas úpravy se odkazem nepřenáší. */
const bezOznaceni = (c: Cesta) => JSON.parse(JSON.stringify({ ...c, upraveno: '', zpetRucne: 0 }, (k, v) => k === 'id' ? 0 : v))

it('plná i nová cesta projde odkazem beze ztráty', async () => {
  for (const c of [plna(), novaCesta(VYCHOZI_NASTAVENI)]) {
    const x = (await prectiOdkaz(hash(await vytvorOdkaz(c, A))))!
    expect(x.id).toBe(c.id)
    expect(bezOznaceni(x)).toEqual(bezOznaceni(c))
    expect(zkratka(x)).toBe(zkratka(c))
  }
})
it('výsledek výpočtu je po otevření odkazu stejný', async () => {
  const c = plna(), x = (await prectiOdkaz(hash(await vytvorOdkaz(c, A))))!
  const v = (y: Cesta) => { const r = spocitej(y, VYCHOZI_NASTAVENI, VYCHOZI_SAZBY, PRIBALENE); return JSON.stringify([r.vyplata, r.celkemKc, r.polozky, r.dny, r.zpravy.map(z => z.text)], (_, z) => typeof z === 'bigint' ? String(z) : z) }
  expect(v(x)).toBe(v(c))
})
it('řádky mají po otevření různá označení', async () => {
  const x = (await prectiOdkaz(hash(await vytvorOdkaz(plna(), A))))!
  const id = [...x.hraniceTam, ...x.hraniceZpet, ...x.letyTam, ...x.letyZpet, ...x.preruseni, ...x.vydaje, ...x.auto.jizdy].map(r => r.id)
  expect(new Set(id).size).toBe(id.length)
})
it('odkaz je bezpečný pro e-mail a rozumně krátký', async () => {
  const o = await vytvorOdkaz(plna(), A)
  expect(o).toMatch(/^https:\/\/priklad\.cz\/#cesta=[\w-]+$/)
  expect(o.length).toBeLessThan(DLOUHY_ODKAZ)
})
it('zkrácený, poškozený nebo cizí odkaz neprojde', async () => {
  const h = hash(await vytvorOdkaz(plna(), A))
  for (const n of [1, 2, 5, 50]) expect(await prectiOdkaz(h.slice(0, -n))).toBe(null)
  for (const x of ['', '#neco', '#cesta=', '#cesta=%%%']) expect(await prectiOdkaz(x)).toBe(null)
})
it('odkaz vede tam, kde aplikace běží, ze souboru na disku nejde vytvořit', () => {
  expect(zaklad({ protocol: 'file:', origin: 'null', pathname: '/Users/x/cestaky.html' })).toBe(null)
  expect(zaklad({ protocol: 'http:', origin: 'http://intranet:8080', pathname: '/cestaky.html' })).toBe('http://intranet:8080/cestaky.html')
  expect(zaklad({ protocol: 'https:', origin: 'https://a.cz', pathname: '/b/' })).toBe('https://a.cz/b/')
})
