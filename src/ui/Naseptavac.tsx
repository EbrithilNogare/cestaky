import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { MENY, moznostiStatu, nabidni, vlastniMena, vlastniStat, type Moznost } from '../vypocet/hledani'
import { Pole } from './prvky'

type Vlastnosti = { popis: string; hodnota: string; zmena: (v: string) => void; pole?: string; moznosti: Moznost[]; prazdny?: string; navrh?: boolean; /** Převede text, který v seznamu není, na hodnotu. Bez ní jde vybrat jen ze seznamu. */ vlastni?: (text: string) => string }
/**
 * Pole, do kterého se píše a pod ním se nabízejí položky. Při vstupu se vyčistí a původní volba zůstane jen naznačená,
 * bez psaní se zase vrátí. Tab, Enter i odchod vezmou zvýrazněnou položku. Smazat jde křížkem nebo klávesou Delete.
 */
export function Naseptavac({ popis, hodnota, zmena, pole, moznosti, prazdny, navrh, vlastni }: Vlastnosti) {
  const [pise, setPise] = useState(false)
  const [psano, setPsano] = useState('')
  const [i, setI] = useState(0)
  const [sipka, setSipka] = useState(false)
  const vstup = useRef<HTMLInputElement>(null), seznam = useRef<HTMLUListElement>(null)
  const nabidka = useMemo(() => pise ? nabidni(moznosti, psano, vlastni) : [], [moznosti, psano, pise])
  const nazev = moznosti.find(m => m.id === hodnota)?.nazev ?? (hodnota === 'cz' ? 'Česko' : hodnota)
  const zvyraznit = sipka || !!psano.trim()
  useEffect(() => { if (pise) seznam.current?.children[i]?.scrollIntoView({ block: 'nearest' }) }, [i, pise])
  // Po výběru zůstává kurzor v poli. Označený text se dalším psaním celý přepíše.
  useEffect(() => { if (!pise && document.activeElement === vstup.current) vstup.current?.select() }, [pise, hodnota])

  const zacni = () => { if (!pise) { setPise(true); setPsano(''); setI(0); setSipka(false) } }
  const zavri = () => { setPise(false); setPsano(''); setI(0); setSipka(false) }
  const vyber = (id: string) => { if (id !== hodnota) zmena(id); zavri() }
  const potvrd = () => { if (pise && zvyraznit && nabidka[i]) vyber(nabidka[i].id); else zavri() }
  const smaz = () => { if (hodnota) zmena(''); setPsano(''); setI(0); setSipka(false) }
  const klavesa = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!pise) { zacni(); return }
      if (nabidka.length) setI((i + (e.key === 'ArrowDown' ? (zvyraznit ? 1 : 0) : -1) + nabidka.length) % nabidka.length)
      setSipka(true)
    } else if (e.key === 'Enter') { e.preventDefault(); if (pise) potvrd(); else zacni() }
    else if (e.key === 'Tab') potvrd()
    else if (e.key === 'Escape' && pise) { e.preventDefault(); zavri() }
    else if (e.key === 'Delete' && !psano) { e.preventDefault(); smaz() }
  }
  return <Pole popis={popis} pole={pole}>{id => <div class={hodnota ? 'naseptavac ma' : 'naseptavac'}>
    <input id={id} ref={vstup} type="text" role="combobox" autocomplete="off" spellcheck={false} maxLength={60} aria-autocomplete="list" aria-expanded={pise} aria-controls={`${id}-s`} aria-activedescendant={pise && zvyraznit && nabidka[i] ? `${id}-${i}` : undefined}
      class={navrh && !hodnota ? 'navrh' : ''} placeholder={nazev || prazdny} value={pise ? psano : nazev}
      onFocus={zacni} onClick={zacni} onKeyDown={klavesa}
      onInput={e => { setPise(true); setPsano(e.currentTarget.value); setI(0); setSipka(false) }}
      // Přepnutí do jiného okna není odchod z pole.
      onBlur={() => { if (document.activeElement !== vstup.current) potvrd() }} />
    {hodnota && <button type="button" class="krizek" tabIndex={-1} aria-label={`Smazat: ${popis}`} title="Smazat" onMouseDown={e => e.preventDefault()} onClick={() => { smaz(); vstup.current?.focus() }}>
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" /></svg></button>}
    {pise && <ul id={`${id}-s`} ref={seznam} role="listbox" aria-label={popis} onMouseDown={e => e.preventDefault()}>
      {nabidka.map((m, k) => <li key={m.vlastni ? '+' : m.id} id={`${id}-${k}`} role="option" aria-selected={k === i && zvyraznit} class={k === i && zvyraznit ? 'vybrane' : m.id === hodnota ? 'soucasne' : ''} onClick={() => vyber(m.id)}>{m.vlastni ? `Použít „${m.nazev}“` : m.nazev}</li>)}
      {!nabidka.length && <li class="nic" role="option" aria-disabled="true" aria-selected={false}>Nic takového v seznamu není.</li>}
    </ul>}
  </div>}</Pole>
}
export function Stat({ staty, prazdny, jenSeznam, ...p }: { popis: string; hodnota: string; zmena: (v: string) => void; staty: { id: string; nazev: string }[]; prazdny: string; pole?: string; jenSeznam?: boolean }) {
  const moznosti = useMemo(() => moznostiStatu(staty), [staty])
  return <Naseptavac {...p} moznosti={moznosti} prazdny={prazdny} navrh={prazdny === 'cílový stát'} vlastni={jenSeznam ? undefined : vlastniStat} />
}
export const Mena = (p: { popis: string; hodnota: string; zmena: (v: string) => void; pole?: string }) => <Naseptavac {...p} moznosti={MENY} prazdny="vyberte měnu" vlastni={vlastniMena} />
