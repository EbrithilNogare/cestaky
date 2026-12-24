import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useId, useState } from 'preact/hooks'
import type { Zprava } from '../vypocet/kontrola'
import type { Zlomek } from '../vypocet/zlomek'
import type { Cas } from '../vypocet/typy'

export const Zpravy = createContext<Zprava[]>([])
/** Nevyplněné údaje se vypisují souhrnně u výsledku, ne červeně u každého pole. */
export const chybi = (z: Zprava) => z.chyba && /^(Doplňte|Vyberte|Přidejte)/.test(z.text)

const nbsp = '\u00a0'
export function penize(z: Zlomek, mena: string, mist = 2) {
  const [c, d] = z.text(mist).split('.')
  return `${c.replace(/\B(?=(\d{3})+$)/g, nbsp)}${d ? ',' + d : ''}${nbsp}${mena === 'CZK' ? 'Kč' : mena}`.replace('-', '−')
}
export function hodiny(m: number) {
  const h = Math.floor(m / 60), x = m % 60
  return x ? `${h}${nbsp}h ${x}${nbsp}min` : `${h}${nbsp}h`
}
export const datum = (d: string) => { const [r, m, x] = d.split('-'); return `${+x}.${nbsp}${+m}.${nbsp}${r}` }
export const denTydne = (d: string) => ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'][new Date(d + 'T00:00:00Z').getUTCDay()]
export const kdy = (c: Cas) => c.d ? `${datum(c.d)} ${c.t}${c.auto ? ' (nepotvrzeno)' : ''}` : ''

export function Hlasky({ pole }: { pole: string }) {
  const z = useContext(Zpravy).filter(x => x.pole === pole && !chybi(x))
  return <>{z.map(x => <p class={x.chyba || x.limit ? 'hlaska chyba' : 'hlaska'} role={x.chyba || x.limit ? 'alert' : undefined}>{x.text}</p>)}</>
}
export function Pole({ popis, pole, napoveda, siroke, children }: { popis: string; pole?: string; napoveda?: string; siroke?: boolean; children: (id: string) => ComponentChildren }) {
  const id = useId()
  return <div class={siroke ? 'pole siroke' : 'pole'} id={pole && `pole-${pole}`}>
    <label for={id}>{popis}</label>
    {children(id)}
    {napoveda && <p class="napoveda">{napoveda}</p>}
    {pole && <Hlasky pole={pole} />}
  </div>
}
export function Text({ doplneno, cervene, popis, hodnota, zmena, cislo, pole, placeholder, navrh, napoveda, siroke }: { doplneno?: boolean; cervene?: boolean; navrh?: boolean; popis: string; hodnota: string; zmena: (v: string) => void; cislo?: boolean; pole?: string; placeholder?: string; napoveda?: string; siroke?: boolean }) {
  return <Pole popis={popis} pole={pole} napoveda={napoveda} siroke={siroke}>{id =>
    <input id={id} type="text" autocomplete="off" class={`${cislo ? 'cislo' : ''} ${navrh ? 'navrh' : ''} ${cervene ? 'nadlimit' : ''} ${doplneno ? 'doplneno' : ''}`} inputMode={cislo ? 'decimal' : undefined} value={hodnota} placeholder={placeholder} onInput={e => zmena(e.currentTarget.value)} />}</Pole>
}
export function Vyber({ popis, hodnota, zmena, moznosti, pole, napoveda }: { popis: string; hodnota: string; zmena: (v: string) => void; moznosti: [string, string][]; pole?: string; napoveda?: string }) {
  return <Pole popis={popis} pole={pole} napoveda={napoveda}>{id =>
    <select id={id} class={hodnota ? '' : 'prazdne'} value={hodnota} onChange={e => zmena(e.currentTarget.value)}>{moznosti.map(([v, t]) => <option value={v} selected={v === hodnota}>{t}</option>)}</select>}</Pole>
}
export function Datum({ popis, hodnota, zmena, pole }: { popis: string; hodnota: string; zmena: (v: string) => void; pole?: string }) {
  return <Pole popis={popis} pole={pole}>{id => <input id={id} class={hodnota ? '' : 'prazdne'} type="date" min="2020-01-01" max="2099-12-31" value={hodnota} onInput={e => zmena(e.currentTarget.value)} />}</Pole>
}
/** „8“, „830“ i „8.30“ převede na 08:30. */
export function upravCas(v: string): string {
  const m = /^(\d{1,2})[:.,\s]?(\d{2})?$/.exec(v.trim())
  if (!m || +m[1] > 23 || +(m[2] ?? 0) > 59) return v.trim()
  return `${m[1].padStart(2, '0')}:${m[2] ?? '00'}`
}
export function DatumCas({ popis, hodnota, zmena, pole, klic, odhad }: { klic?: string; odhad?: boolean; popis: string; hodnota: Cas; zmena: (c: Cas) => void; pole?: string }) {
  const id = useId()
  const [t, setT] = useState(hodnota.t)
  useEffect(() => setT(hodnota.t), [hodnota.t])
  const spatne = t !== '' && t === hodnota.t && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
  const barva = hodnota.auto || odhad ? 'doplneno' : ''
  return <div class="pole datumcas" id={klic ? `pole-cas-${klic}` : pole && `pole-${pole}`} role="group" aria-label={popis}>
    <label for={id}>{popis}</label>
    <div class="dvojice">
      <input id={id} class={hodnota.d ? barva : 'prazdne'} type="date" min="2020-01-01" max="2099-12-31" aria-label={`${popis}, datum`} value={hodnota.d} onInput={e => zmena({ d: e.currentTarget.value, t: upravCas(t) })} />
      <input type="text" inputMode="numeric" class={`cas ${barva}`} autocomplete="off" placeholder="8:30" aria-label={`${popis}, čas`} value={t}
        onInput={e => { const v = e.currentTarget.value; setT(v); if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) zmena({ d: hodnota.d, t: v }) }}
        onBlur={() => { const v = upravCas(t); setT(v); if (v !== hodnota.t) zmena({ d: hodnota.d, t: v }) }} />
    </div>
    {spatne && <p class="hlaska chyba" role="alert">Čas zadejte od 0:00 do 23:59, například 8:30.</p>}
    {hodnota.auto && hodnota.t && <p class="predvyplneno">Předvyplněno podle předchozího času. <button type="button" class="odkaz" aria-label={`${popis}: čas souhlasí`} onClick={() => zmena({ d: hodnota.d, t: hodnota.t })}>Souhlasí</button></p>}
    {pole && <Hlasky pole={pole} />}
  </div>
}
export function Zaskrtni({ popis, hodnota, zmena, napoveda }: { popis: string; hodnota: boolean; zmena: (v: boolean) => void; napoveda?: string }) {
  return <div class="zaskrtni"><label><input type="checkbox" checked={hodnota} onChange={e => zmena(e.currentTarget.checked)} /> {popis}</label>{napoveda && <p class="napoveda">{napoveda}</p>}</div>
}
export function Prepinac({ popis, hodnota, zmena, moznosti }: { popis: string; hodnota: string; zmena: (v: string) => void; moznosti: [string, string][] }) {
  const id = useId()
  return <fieldset class="prepinac"><legend>{popis}</legend><div>{moznosti.map(([v, t]) =>
    <label class={v === hodnota ? 'zvoleno' : ''}><input type="radio" name={id} checked={v === hodnota} onChange={() => zmena(v)} />{t}</label>)}</div></fieldset>
}
const CASTE = ['slovensko', 'nemecko', 'rakousko', 'polsko', 'italie', 'madarsko', 'francie']
export function Stat({ popis, hodnota, zmena, staty, prazdny, pole }: { popis: string; hodnota: string; zmena: (v: string) => void; staty: { id: string; nazev: string }[]; prazdny: string; pole?: string }) {
  const o = (s: { id: string; nazev: string }) => <option value={s.id} selected={s.id === hodnota}>{s.nazev}</option>
  return <Pole popis={popis} pole={pole}>{id => <select id={id} class={hodnota ? '' : prazdny === 'cílový stát' ? 'doplneno' : 'prazdne'} value={hodnota} onChange={e => zmena(e.currentTarget.value)}>
    <option value="" selected={!hodnota}>{prazdny}</option>
    <optgroup label="Časté">{CASTE.map(c => staty.find(s => s.id === c)).filter(s => !!s).map(o)}</optgroup>
    <optgroup label="Všechny">{staty.filter(s => !CASTE.includes(s.id)).map(o)}</optgroup>
  </select>}</Pole>
}
export function Sekce({ nadpis, popis, children }: { nadpis: string; popis?: string; children: ComponentChildren }) {
  return <section class="sekce"><h2>{nadpis}</h2>{popis && <p class="uvod">{popis}</p>}{children}</section>
}
export const Odebrat = ({ co, akce }: { co: string; akce: () => void }) => <button type="button" class="odebrat" onClick={akce} aria-label={`Odebrat ${co}`}>Odebrat</button>
