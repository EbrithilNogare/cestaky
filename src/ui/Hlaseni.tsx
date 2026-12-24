import { useState } from 'preact/hooks'
import { chybaHlaseni, posliHlaseni, prazdneHlaseni, textHlaseni, type Hlaseni } from '../uloziste/hlaseni'
import { Pole, Text } from './prvky'

/** Rozepsaný text drží App, aby se neztratil při nahlédnutí do cesty. */
export function NahlasitChybu({ h, zmena }: { h: Hlaseni; zmena: (h: Hlaseni) => void }) {
  const [stav, setStav] = useState<'' | 'posila' | 'odeslano'>('')
  const [chyba, setChyba] = useState('')
  const [nedoslo, setNedoslo] = useState(false)
  const [zkopirovano, setZkopirovano] = useState('')
  const uprav = (x: Partial<Hlaseni>) => { zmena({ ...h, ...x }); setChyba(''); setNedoslo(false); setZkopirovano('') }
  const posli = async (e: Event) => {
    e.preventDefault()
    if (stav === 'posila') return
    const spatne = chybaHlaseni(h)
    setNedoslo(false); setChyba(spatne)
    if (spatne) return
    setStav('posila')
    const duvod = await posliHlaseni(h)
    setStav(duvod ? '' : 'odeslano'); setChyba(duvod); setNedoslo(!!duvod)
    if (!duvod) zmena(prazdneHlaseni())
  }
  const kopiruj = () => navigator.clipboard.writeText(textHlaseni(h)).then(() => setZkopirovano('Zkopírováno.'), () => setZkopirovano('Kopírování prohlížeč nepovolil.'))
  const oblast = (popis: string, klic: 'popis' | 'zadano' | 'cekano', placeholder?: string) => <Pole popis={popis}>{id =>
    <textarea id={id} rows={klic === 'popis' ? 4 : 3} maxLength={5000} required={klic === 'popis'} disabled={stav === 'posila'} placeholder={placeholder} value={h[klic]} onInput={e => uprav({ [klic]: e.currentTarget.value })} />}</Pole>

  if (stav === 'odeslano') return <div class="nastaveni"><h1>Nahlásit chybu</h1>
    <section class="sekce"><p role="status">Hlášení je odeslané, děkujeme.</p><div class="tlacitka"><button type="button" onClick={() => setStav('')}>Napsat další</button></div></section></div>
  return <div class="nastaveni"><h1>Nahlásit chybu</h1>
    <form class="sekce" noValidate onSubmit={posli}>
      {oblast('Co nefunguje nebo co byste zlepšili?', 'popis')}
      {oblast('Co jste zadali a co aplikace spočítala? (nepovinné)', 'zadano', 'Rakousko, 2. 3. 8:00 až 3. 3. 18:00, vyšlo 45 EUR')}
      {oblast('Co jste čekali? (nepovinné)', 'cekano')}
      <div class="mrizka"><Text popis="Jméno (nepovinné)" hodnota={h.jmeno} zmena={jmeno => uprav({ jmeno })} />
        <Text popis="E-mail pro odpověď (nepovinný)" hodnota={h.email} zmena={email => uprav({ email })} /></div>
      <input type="checkbox" name="botcheck" hidden tabIndex={-1} checked={h.past} onChange={e => uprav({ past: e.currentTarget.checked })} />
      <p class="uvod">Odešle se jen to, co sem napíšete, verze aplikace a typ prohlížeče. Vaše cesty se nepřikládají. Hlášení doručuje správci aplikace služba Web3Forms, která si ho ukládá spolu s vaší IP adresou. Nepište proto osobní údaje jiných lidí.</p>
      {chyba && <p class="hlaska chyba" role="alert">{chyba}{nedoslo && ' Text tu zůstal. Zkuste to později, nebo ho zkopírujte a pošlete jinak.'}</p>}
      <div class="tlacitka"><button type="submit" class="primarni" disabled={stav === 'posila'}>{stav === 'posila' ? 'Odesílá se…' : 'Poslat'}</button>
        {nedoslo && <button type="button" onClick={kopiruj}>Zkopírovat hlášení</button>}{zkopirovano && <span role="status" class="pevne">{zkopirovano}</span>}</div>
    </form></div>
}
