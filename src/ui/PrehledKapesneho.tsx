import { useState } from 'preact/hooks'
import { jineNazvy, najdi } from '../vypocet/hledani'
import type { Sazby } from '../vypocet/sazby'
import { PROCENTA_KAPESNEHO } from '../vypocet/typy'
import { platneKapesne } from '../vypocet/stravne'
import { Zlomek, procent, zl } from '../vypocet/zlomek'
import { Prepinac, Text, Vyber, datum } from './prvky'
import { Predpisy } from './Predpisy'

const DOBY: Record<string, Zlomek> = { '3': Zlomek.z(1n), '2': Zlomek.z(2n, 3n), '1': Zlomek.z(1n, 3n) }

export function PrehledKapesneho({ sazby }: { sazby: Sazby }) {
  const [od, setOd] = useState(() => { const d = new Date().toISOString().slice(0, 10); return (sazby.zahranicni_stravne.find(x => x.od <= d && d <= x.do) ?? sazby.zahranicni_stravne.at(-1)!).od })
  const [doba, setDoba] = useState('3')
  const [hledat, setHledat] = useState('')
  const o = sazby.zahranicni_stravne.find(x => x.od === od) ?? sazby.zahranicni_stravne.at(-1)!
  const [vlastni, setVlastni] = useState('')
  const ok = platneKapesne(vlastni)
  const staty = najdi(o.sazby.map(s => ({ ...s, jinak: [jineNazvy(s.id), ...(s.zahrnuje ?? [])].join(' ') })), hledat)
  const c = (z: Zlomek) => z.text().replace('.', ',')
  return <div class="nastaveni"><h1>Kapesné podle států</h1>
    <section class="sekce">
      <p class="uvod">Částky za jeden den. Kapesné k cestě se zadává přímo u ní a jen se schválením předem.</p>
      <div class="mrizka">
        <Text popis="Hledat stát" hodnota={hledat} zmena={setHledat} />
        <Vyber popis="Období" hodnota={o.od} zmena={setOd} moznosti={sazby.zahranicni_stravne.map(x => [x.od, `${datum(x.od)} až ${datum(x.do)}`])} />
      </div>
      <Prepinac popis="Doba v zahraničí za den" hodnota={doba} zmena={setDoba} moznosti={[['3', 'nad 18 h'], ['2', 'nad 12 do 18 h'], ['1', '1 až 12 h']]} />
      <p class="napoveda">Do posledního sloupce dopište vlastní procento, částky se hned přepočítají.</p>
      {vlastni.trim() && !ok && <p class="hlaska chyba" role="alert">Procento musí být větší než 0 a nejvýš 40, například 2 nebo 2,5.</p>}
      {staty.length === 0 ? <p>Takový stát ve vyhlášce není. Platí pro něj sazba pro neuvedená území.</p> :
        <div class="tabulka"><table class="prehled"><thead><tr><th scope="col">Stát</th><th scope="col">Měna</th><th scope="col" class="p">Stravné</th>{PROCENTA_KAPESNEHO.map(p => <th scope="col" class="p">{p} %</th>)}<th scope="col" class="p vlastni"><label><input type="text" inputMode="decimal" autocomplete="off" aria-label="Vlastní procento kapesného" placeholder="2,5" value={vlastni} onInput={e => setVlastni(e.currentTarget.value)} /> %</label></th></tr></thead>
          <tbody>{staty.map(s => { const z = zl(s.sazba).krat(DOBY[doba]); return <tr key={s.id}><th scope="row">{s.nazev}</th><td>{s.mena}</td><td class="p">{c(z)}</td>{PROCENTA_KAPESNEHO.map(p => <td class="p">{c(z.krat(procent(p)))}</td>)}<td class="p vlastni">{ok ? c(z.krat(procent(vlastni))) : ''}</td></tr> })}</tbody></table></div>}
      <p class="napoveda">Zdroj sazeb: <Predpisy text={o.predpis} /></p>
    </section></div>
}
