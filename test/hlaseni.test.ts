import { afterEach, expect, it, vi } from 'vitest'
import { chybaHlaseni, posliHlaseni, prazdneHlaseni, textHlaseni } from '../src/uloziste/hlaseni'

afterEach(() => vi.unstubAllGlobals())
const h = { ...prazdneHlaseni(), popis: ' Špatný součet ', email: 'a@b.cz' }
const odpoved = (status: number, telo: unknown) => { const f = vi.fn(async (_u: string, _o: RequestInit) => new Response(JSON.stringify(telo), { status })); vi.stubGlobal('fetch', f); return f }

it('kontroluje povinný popis a tvar e-mailu', () => {
  expect(chybaHlaseni(prazdneHlaseni())).toContain('Napište')
  expect(chybaHlaseni({ ...h, email: 'neco' })).toContain('E-mail')
  expect(chybaHlaseni(h)).toBe('')
  expect(chybaHlaseni({ ...h, email: '' })).toBe('')
})
it('pošle jen napsaný text, verzi a prohlížeč', async () => {
  const f = odpoved(200, { success: true })
  expect(await posliHlaseni(h)).toBe('')
  const telo = JSON.parse(f.mock.calls[0][1].body as string)
  expect(Object.keys(telo).sort()).toEqual(['access_key', 'email', 'from_name', 'message', 'subject'])
  expect(telo.message).toBe(textHlaseni(h))
  expect(telo.message).toContain('Co nefunguje nebo co zlepšit:\nŠpatný součet')
  expect(telo.message).not.toContain('Co člověk čekal')
})
it('nevydává neúspěch za odeslání', async () => {
  odpoved(400, { success: false }); expect(await posliHlaseni(h)).not.toBe('')
  odpoved(200, { success: false }); expect(await posliHlaseni(h)).not.toBe('')
  odpoved(429, {}); expect(await posliHlaseni(h)).toContain('nepřijímá')
  vi.stubGlobal('fetch', async () => { throw new TypeError() }); expect(await posliHlaseni(h)).toContain('spojit')
})
