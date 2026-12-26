import { createContext, type ComponentChildren } from 'preact'
import { useContext, useEffect, useId, useState } from 'preact/hooks'
import type { Zprava } from '../vypocet/kontrola'
import { penize } from '../vypocet/zlomek'
import type { Cas } from '../vypocet/typy'
import { jdePrevest, naCesky, naMistni, posunUtc, type Pasmo } from '../vypocet/pasma'

export const Zpravy = createContext<Zprava[]>([])
/** Nevyplněné údaje se vypisují souhrnně u výsledku, ne červeně u každého pole. */
export const chybi = (z: Zprava) => z.chyba && /^(Doplňte|Vyberte|Přidejte)/.test(z.text)

export { penize }
const nbsp = '\u00a0'
export function hodiny(m: number) {
  const h = Math.floor(m / 60), x = m % 60
  return x ? `${h}${nbsp}h ${x}${nbsp}min` : `${h}${nbsp}h`
}
export const datum = (d: string) => { const [r, m, x] = d.split('-'); return `${+x}.${nbsp}${+m}.${nbsp}${r}` }
export const denTydne = (d: string) => ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so'][new Date(d + 'T00:00:00Z').getUTCDay()]
export const kdy = (c: Cas) => c.d ? `${datum(c.d)} ${c.t}${c.auto ? ' (nepotvrzeno)' : ''}` : ''

export function Hlasky({ pole }: { pole: string }) {
  const z = useContext(Zpravy).filter(x => x.pole === pole && !chybi(x) && !x.uPole)
  return <>{z.map(x => <p class={x.chyba || x.limit ? 'hlaska chyba' : 'hlaska'} role={x.chyba || x.limit ? 'alert' : undefined}>{x.text}</p>)}</>
}
/** Poznámka k modrému údaji, který doplnila aplikace, s možností ho potvrdit. */
export type Potvrzeni = { text: string; akce: () => void }
const Souhlasi = ({ popis, text, akce }: Potvrzeni & { popis: string }) => <p class="predvyplneno">{text} <button type="button" class="odkaz" aria-label={`${popis}: souhlasí`} onClick={akce}>Souhlasí</button></p>
export function Pole({ popis, pole, napoveda, siroke, potvrd, children }: { potvrd?: Potvrzeni; popis: string; pole?: string; napoveda?: string; siroke?: boolean; children: (id: string) => ComponentChildren }) {
  const id = useId()
  return <div class={siroke ? 'pole siroke' : 'pole'} id={pole && `pole-${pole}`}>
    <label for={id}>{popis}</label>
    {children(id)}
    <div class="pod">{potvrd && <Souhlasi popis={popis} {...potvrd} />}{napoveda && <p class="napoveda">{napoveda}</p>}{pole && <Hlasky pole={pole} />}</div>
  </div>
}
export function Text({ potvrd, doplneno, cervene, popis, hodnota, zmena, cislo, pole, placeholder, navrh, napoveda, siroke }: { potvrd?: Potvrzeni; doplneno?: boolean; cervene?: boolean; navrh?: boolean; popis: string; hodnota: string; zmena: (v: string) => void; cislo?: boolean; pole?: string; placeholder?: string; napoveda?: string; siroke?: boolean }) {
  return <Pole popis={popis} pole={pole} napoveda={napoveda} siroke={siroke} potvrd={potvrd}>{id =>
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
type VstupCasu = { klic?: string; odhad?: boolean; popis: string; hodnota: Cas; zmena: (c: Cas) => void; pole?: string; potvrd?: Potvrzeni; pasmo?: Pasmo; zmenaPasma?: (x: Pick<Cas, 'cesky' | 'zona'>) => void }
/** Uživatel vidí a píše čas v pásmu daného místa. Ven jde vždy čas český. */
export function DatumCas({ popis, hodnota, zmena, pole, klic, odhad, potvrd, pasmo, zmenaPasma }: VstupCasu) {
  const id = useId()
  const zona = pasmo?.zona ?? '', uplny = jdePrevest(hodnota)
  const cas = zona ? naMistni(hodnota, zona) : hodnota
  const [t, setT] = useState(cas.t)
  useEffect(() => setT(cas.t), [cas.t])
  const spatne = t !== '' && t === cas.t && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
  const barva = hodnota.auto || odhad ? 'doplneno' : ''
  // Vyplněný čas si drží i město, pod kterým ho uživatel zadal.
  const zapsana = zona && pasmo!.mesta!.length > 1 ? zona : hodnota.zona
  const posli = (d: string, t: string) => {
    const x: Cas = { d, t, ...(hodnota.cesky && { cesky: true }), ...(zapsana && { zona: zapsana }) }
    zmena(zona ? naCesky(x, zona) : x)
  }
  const druhy = pasmo?.mistni && uplny ? (zona ? hodnota : naMistni(hodnota, pasmo.mistni)) : null
  return <div class="pole datumcas" id={klic ? `pole-cas-${klic}` : pole && `pole-${pole}`} role="group" aria-label={popis}>
    <label for={id}>{popis}{pasmo?.mistni && ' '}{pasmo?.mistni && <span class="ktery">{zona ? `místní čas, ${posunUtc(hodnota, zona)}` : `český čas, ${posunUtc(hodnota)}`}</span>}</label>
    <div class="dvojice">
      <input id={id} class={cas.d ? barva : 'prazdne'} type="date" min="2020-01-01" max="2099-12-31" aria-label={`${popis}, datum`} value={cas.d} onInput={e => posli(e.currentTarget.value, upravCas(t))} />
      <input type="text" inputMode="numeric" class={`cas ${barva}`} autocomplete="off" placeholder="hh:mm" aria-label={`${popis}, čas`} value={t}
        onInput={e => { const v = e.currentTarget.value; setT(v); if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) posli(cas.d, v) }}
        onBlur={() => { const v = upravCas(t); setT(v); if (v !== cas.t) posli(cas.d, v) }} />
    </div>
    <div class="pod">{pasmo?.mistni && <div class="pasmo">
      {zona && pasmo.mesta!.length > 1 && <select aria-label={`${popis}, časové pásmo`} value={zona} onChange={e => zmenaPasma?.({ zona: e.currentTarget.value })}>{pasmo.mesta!.map(m => <option value={m.zona} selected={m.zona === zona}>{posunUtc(hodnota, m.zona)} · {m.nazev}</option>)}</select>}
      <p>{druhy && <span class="prepocet">= {druhy.d !== cas.d && `${datum(druhy.d)} `}{druhy.t} {zona ? 'českého' : 'místního'} času ({posunUtc(hodnota, zona ? undefined : pasmo!.mistni)})</span>} <button type="button" class="odkaz" aria-label={`${popis}: ${zona ? 'zadat v českém čase' : 'zadat v místním čase'}`} onClick={() => zmenaPasma?.({ cesky: zona ? true : undefined })}>{zona ? 'Zadat česky' : 'Zadat místní'}</button></p></div>}
      {pasmo && !pasmo.mesta && <p class="napoveda">Časové pásmo tohoto státu neznáme, zadejte český čas.</p>}
      {spatne && <p class="hlaska chyba" role="alert">Čas zadejte od 0:00 do 23:59, například 8:30.</p>}
      {hodnota.auto && hodnota.t && <Souhlasi popis={popis} text={hodnota.podleTam ? 'Odhad podle délky cesty tam.' : 'Předvyplněno podle předchozího času.'} akce={() => posli(cas.d, cas.t)} />}
      {potvrd && <Souhlasi popis={popis} {...potvrd} />}
      {pole && <Hlasky pole={pole} />}</div>
  </div>
}
export function Zaskrtni({ popis, hodnota, zmena, napoveda }: { popis: string; hodnota: boolean; zmena: (v: boolean) => void; napoveda?: string }) {
  return <div class="zaskrtni"><label><input type="checkbox" checked={hodnota} onChange={e => zmena(e.currentTarget.checked)} /> {popis}</label>{napoveda && <p class="napoveda">{napoveda}</p>}</div>
}
/** `potvrzuje`: i kliknutí na už vybranou možnost je volba uživatele. */
export function Prepinac({ popis, hodnota, zmena, moznosti, potvrzuje }: { potvrzuje?: boolean; popis: string; hodnota: string; zmena: (v: string) => void; moznosti: [string, string][] }) {
  const id = useId()
  return <fieldset class="prepinac"><legend>{popis}</legend><div>{moznosti.map(([v, t]) =>
    <label class={v === hodnota ? 'zvoleno' : ''}><input type="radio" name={id} checked={v === hodnota} onChange={() => zmena(v)} onClick={() => { if (potvrzuje && v === hodnota) zmena(v) }} />{t}</label>)}</div></fieldset>
}
export function Sekce({ nadpis, popis, children }: { nadpis: string; popis?: string; children: ComponentChildren }) {
  return <section class="sekce"><h2>{nadpis}</h2>{popis && <p class="uvod">{popis}</p>}{children}</section>
}
/** Tlačítko nebo text v řádku polí. Stojí na úrovni políček, ne popisků. */
export const VRadku = ({ children }: { children: ComponentChildren }) => <div class="pole bezpopisku">{children}</div>
export const Odebrat = ({ co, akce }: { co: string; akce: () => void }) => <button type="button" class="zrusit" onClick={akce} aria-label={`Odebrat ${co}`} title={`Odebrat ${co}`}><svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" /></svg></button>
