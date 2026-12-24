import { expect, it } from 'vitest'
import { navaz, predvyplnene } from '../src/vypocet/navaznost'
import { novaCesta, novyLet, VYCHOZI_NASTAVENI as N } from '../src/vypocet/nova'

const D = '2027-03-02'
const let_ = () => { const c = novaCesta(N); c.zahranicni = true; c.dopravaTam = c.dopravaZpet = 'letadlo'; c.cilStat = 'italie'; return c }
it('odjezd na letiště → odlet → přílet → příjezd', () => {
  const c = let_(), l = c.letyTam[0]
  c.start.cas = { d: D, t: '06:00' }; navaz(c, 'start', N)
  expect(l.odlet).toEqual({ d: D, t: '06:00', auto: true }); expect(l.prilet.d).toBe('')
  l.odlet = { d: D, t: '10:00' }; navaz(c, `${l.id}-odlet`, N); expect(l.prilet.t).toBe('10:00')
  l.prilet = { d: D, t: '12:00' }; navaz(c, `${l.id}-prilet`, N); expect(c.cil.cas).toEqual({ d: D, t: '12:00', auto: true })
  expect(c.zpet.cas.d).toBe(''); expect(predvyplnene(c, N)).toEqual(['cil'])
  c.start.cas = { d: D, t: '07:00' }; navaz(c, 'start', N); expect(l.odlet).toEqual({ d: D, t: '10:00' })
})
it('změna se propíše i dalšími předvyplněnými časy', () => {
  const c = let_(), l = c.letyTam[0]
  c.cil.cas = { d: D, t: '06:00', auto: true }; l.prilet = { d: D, t: '06:00', auto: true }
  l.odlet = { d: D, t: '10:00' }; navaz(c, `${l.id}-odlet`, N); expect([l.prilet.t, c.cil.cas.t]).toEqual(['10:00', '10:00'])
})
it('přestup navazuje na předchozí přílet', () => {
  const c = let_(); c.letyTam[0].prilet = { d: D, t: '12:00' }; c.letyTam.push(novyLet()); navaz(c, `${c.letyTam[0].id}-prilet`, N)
  expect(c.letyTam[1].odlet.t).toBe('12:00')
})
it('pozemní cesta respektuje odhad hranice', () => {
  const c = let_(); c.dopravaTam = c.dopravaZpet = 'auto'
  c.start.cas = { d: D, t: '23:00' }; navaz(c, 'start', N); expect(c.cil.cas).toEqual({ d: '2027-03-03', t: '01:00', auto: true })
  c.zpet.cas = { d: '2027-03-04', t: '09:00' }; navaz(c, 'zpet', N); expect(c.konec.cas).toEqual({ d: '2027-03-04', t: '', auto: true })
})
