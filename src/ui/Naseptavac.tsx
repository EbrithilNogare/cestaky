import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { MENY, bezDiakritiky, moznostiStatu, najdi, type Moznost } from '../vypocet/hledani'
import { Pole } from './prvky'

type Vlastnosti = { popis: string; hodnota: string; zmena: (v: string) => void; pole?: string; moznosti: Moznost[]; prazdny?: string; /** Prázdné pole je platná volba. */ smiPrazdny?: boolean; navrh?: boolean }
/** Pole, do kterého se píše a pod ním se nabízejí položky. Tab i Enter vyberou tu zvýrazněnou. */
export function Naseptavac({ popis, hodnota, zmena, pole, moznosti, prazdny, smiPrazdny, navrh }: Vlastnosti) {
  const [psano, setPsano] = useState<string | null>(null)
  const [otevreno, setOtevreno] = useState(false)
  const [i, setI] = useState(0)
  const [sipka, setSipka] = useState(false)
  const vybrano = useRef(false), seznam = useRef<HTMLUListElement>(null)
  const nabidka = useMemo(() => otevreno ? najdi(moznosti, psano ?? '') : [], [moznosti, psano, otevreno])
  const text = psano ?? moznosti.find(m => m.id === hodnota)?.nazev ?? hodnota
  useEffect(() => { if (otevreno) seznam.current?.children[i]?.scrollIntoView({ block: 'nearest' }) }, [i, otevreno])

  const zavri = () => { setOtevreno(false); setPsano(null); setI(0); setSipka(false) }
  const vyber = (id: string) => { if (id !== hodnota) zmena(id); zavri() }
  /** Potvrdí rozepsané. Samotný průchod polem nic nemění. */
  const potvrd = () => {
    if (psano !== null && !psano.trim() && !sipka) { if (smiPrazdny) vyber(''); else zavri() }
    else if ((psano !== null || sipka) && nabidka[i]) vyber(nabidka[i].id)
    else zavri()
  }
  const klavesa = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!otevreno) { setOtevreno(true); return }
      if (nabidka.length) setI((i + (e.key === 'ArrowDown' ? (sipka || psano ? 1 : 0) : -1) + nabidka.length) % nabidka.length)
      setSipka(true)
    } else if (e.key === 'Enter') { e.preventDefault(); if (otevreno) potvrd(); else setOtevreno(true) }
    else if (e.key === 'Tab') { vybrano.current = true; potvrd() }
    else if (e.key === 'Escape' && otevreno) { e.preventDefault(); zavri() }
  }
  const odchod = () => {
    if (vybrano.current) { vybrano.current = false; return }
    // Po kliknutí jinam se vezme jen jednoznačná shoda.
    const q = bezDiakritiky(psano ?? ''), presna = q ? nabidka.find(m => bezDiakritiky(m.nazev) === q || bezDiakritiky(m.id) === q) ?? (nabidka.length === 1 ? nabidka[0] : undefined) : undefined
    if (presna) vyber(presna.id)
    else if (psano !== null && !q && smiPrazdny) vyber('')
    else zavri()
  }
  return <Pole popis={popis} pole={pole}>{id => <div class="naseptavac">
    <input id={id} type="text" role="combobox" autocomplete="off" spellcheck={false} aria-autocomplete="list" aria-expanded={otevreno} aria-controls={`${id}-s`} aria-activedescendant={otevreno && nabidka[i] ? `${id}-${i}` : undefined}
      class={navrh ? 'navrh' : ''} placeholder={prazdny} value={text}
      onFocus={e => { vybrano.current = false; e.currentTarget.select(); setOtevreno(true) }} onClick={() => setOtevreno(true)}
      onInput={e => { setPsano(e.currentTarget.value); setI(0); setSipka(false); setOtevreno(true) }} onKeyDown={klavesa} onBlur={odchod} />
    {otevreno && <ul id={`${id}-s`} ref={seznam} role="listbox" aria-label={popis} onMouseDown={e => e.preventDefault()}>
      {nabidka.map((m, k) => <li key={m.id} id={`${id}-${k}`} role="option" aria-selected={k === i} class={k === i && (psano || sipka) ? 'vybrane' : m.id === hodnota ? 'soucasne' : ''} onClick={() => vyber(m.id)}>{m.nazev}</li>)}
      {!nabidka.length && <li class="nic" role="option" aria-disabled="true" aria-selected={false}>Nic takového v seznamu není.</li>}
    </ul>}
  </div>}</Pole>
}
export function Stat({ staty, prazdny, ...p }: { popis: string; hodnota: string; zmena: (v: string) => void; staty: { id: string; nazev: string }[]; prazdny: string; pole?: string }) {
  const moznosti = useMemo(() => moznostiStatu(staty), [staty])
  return <Naseptavac {...p} moznosti={moznosti} prazdny={prazdny} smiPrazdny navrh={prazdny === 'cílový stát'} />
}
export const Mena = (p: { popis: string; hodnota: string; zmena: (v: string) => void; pole?: string }) => <Naseptavac {...p} moznosti={MENY} prazdny="vyberte měnu" />
