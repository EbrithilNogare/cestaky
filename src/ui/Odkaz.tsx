import { useEffect, useState } from 'preact/hooks'
import { DLOUHY_ODKAZ, vytvorOdkaz, zaklad } from '../uloziste/odkaz'
import type { Cesta } from '../vypocet/typy'

const adresa = zaklad(location)

export function Odkaz({ c, zbyva }: { c: Cesta; zbyva: number }) {
  // Připraví se předem, Safari dovolí kopírovat jen hned po kliknutí.
  const [odkaz, setOdkaz] = useState('')
  const [stav, setStav] = useState<'' | 'ok' | 'rucne'>('')
  useEffect(() => {
    setStav(''); setOdkaz('')
    if (!adresa) return
    let plati = true
    vytvorOdkaz(c, adresa).then(x => { if (plati) setOdkaz(x) }, () => {})
    return () => { plati = false }
  }, [c])
  const kopiruj = async () => { try { await navigator.clipboard.writeText(odkaz); setStav('ok') } catch { setStav('rucne') } }
  return <div class="odkaz-cesty">
    <button type="button" disabled={!odkaz} onClick={kopiruj}>Zkopírovat odkaz pro účetní</button>
    <div role="status">
      {stav === 'ok' && <p>Odkaz je zkopírovaný, vložte ho do e-mailu účetní.</p>}
      {stav === 'rucne' && <p>Prohlížeč kopírování nepovolil. Označte odkaz a zkopírujte ho ručně.</p>}
      {stav && zbyva > 0 && <p class="overit">V cestě ještě zbývá doplnit nebo opravit: {zbyva}.</p>}
      {stav && odkaz.length > DLOUHY_ODKAZ && <p class="overit">Odkaz je dlouhý a některé poštovní programy ho mohou zkrátit. Ověřte, že jde otevřít.</p>}
    </div>
    {stav === 'rucne' && <input type="text" readOnly aria-label="Odkaz na cestu" value={odkaz} onFocus={e => e.currentTarget.select()} />}
    <p class="napoveda">{adresa ? 'Odkaz obsahuje všechno, co jste v cestě vyplnili, včetně jména. Posílejte ho jen tomu, kdo to má vidět.'
      : 'Aplikaci máte otevřenou ze souboru na disku, odkaz by u nikoho jiného nefungoval. Vytvořte ho ve verzi na webu.'}</p>
  </div>
}
