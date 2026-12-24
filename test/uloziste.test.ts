import { expect, it, vi } from 'vitest'
import { najdiKurz } from '../src/vypocet/meny'
import { PRIBALENE, precti, prazdnyStav, trvale } from '../src/uloziste/uloziste'
import { novaCesta, VYCHOZI_NASTAVENI } from '../src/vypocet/nova'
import { VYCHOZI_SAZBY } from '../src/vypocet/sazby'

it('záloha a obnova vrátí stejná data', () => {
  const s = prazdnyStav(), c = novaCesta(VYCHOZI_NASTAVENI)
  c.zahranicni = true; c.jidla = { '2027-03-02': { s: true, sKde: 'cz' } }; c.kurzy = { EUR: { kurz: '24,5', mnozstvi: '1', datum: '2027-03-02' } }; c.statDne = { '2027-03-02': 'italie' }
  c.hraniceTam.push({ id: 'x', stat: 'rakousko', cas: { d: '2027-03-02', t: '10:00' }, odhad: false })
  c.vydaje = [{ id: 'v', druh: 'ubytovani', popis: 'Hotel', datum: '', castka: '100', mena: 'EUR', zaPreruseni: '0', noci: '2', oblast: 'svet', souhlas: true, souhlasil: 'N' }]
  c.auto.jizdy = [{ id: 'j', datum: '2027-03-02', popis: 'tam', km: '5', kmZahr: '' }]
  c.preruseni = [{ id: 'p', od: { d: '2027-03-02', t: '10:00' }, do: { d: '2027-03-03', t: '10:00' }, duvod: 'volno' }]
  c.kapesne = { schvaleno: true, schvalil: 'N', procento: '12', staty: { italie: '2,5' } }
  c.cil.cas = { d: '2027-03-02', t: '12:00', auto: true }
  c.cislo = '2027/015'
  s.cesty = [c]; s.listky = { '2027-03-02': { EUR: ['1', '24,5'] } }; s.sazby = VYCHOZI_SAZBY; s.zaloha = '2027-01-01'
  s.nastaveni.firma = [{ id: 'f', od: '2027-01-01', do: '2027-12-31', stravne: ['180', '', ''], kraceni: ['', '20', ''], procentoZahr: '80', km: '' }]
  expect(precti(JSON.stringify(s))).toEqual(s)
})
it('kurz na Nový rok 2026 je z 31. 12. 2025', () => {
  const c = novaCesta(VYCHOZI_NASTAVENI); c.start.cas = { d: '2026-01-01', t: '10:00' }
  expect(najdiKurz('USD', c, PRIBALENE)?.datum).toBe('2025-12-31')
})
it('cizí nebo poškozený soubor odmítne', () => {
  for (const t of ['', '{', '[]', '{"cesty":1}', '{"cesty":[],"verze":99}']) expect(precti(t)).toBeNull()
  expect(precti('{"verze":1,"cesty":[{"id":"a","start":5,"vydaje":[null]}]}')!.cesty[0]).toMatchObject({ cislo: '', start: { cas: { d: '', t: '' } } })
})

it('trvalé úložiště: povoleno, odmítnuto, nepodporováno a chyba', async () => {
  const s = (storage: unknown) => vi.stubGlobal('navigator', { storage })
  const persist = vi.fn(async () => true)
  s({ persisted: async () => true, persist }); expect(await trvale()).toBe(true)
  expect(persist).not.toHaveBeenCalled()
  s({ persisted: async () => false, persist }); expect(await trvale()).toBe(true)
  s({ persisted: async () => false, persist: async () => false }); expect(await trvale()).toBe(false)
  s(undefined); expect(await trvale()).toBe(null)
  s({ persisted: async () => { throw new Error() }, persist }); expect(await trvale()).toBe(null)
  vi.unstubAllGlobals()
})

it('nová cesta má účel pracovní, smazaný účel zůstane po načtení prázdný', () => {
  const s = prazdnyStav(), c = novaCesta(VYCHOZI_NASTAVENI)
  expect(c.ucel).toBe('pracovní')
  c.ucel = ''; s.cesty = [c]
  expect(precti(JSON.stringify(s))!.cesty[0].ucel).toBe('')
})
