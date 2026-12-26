import type { ComponentChildren } from 'preact'
import type { Polozka } from '../vypocet/auto'
import { OBLASTI } from '../vypocet/ubytovani'
import { zachovana, type Kurz } from '../vypocet/meny'
import { NULA, soucet, zl, type Zlomek } from '../vypocet/zlomek'
import { autoCelkem, type Vysledek as V } from '../vypocet/cesta'
import type { Castka, VysledekDne } from '../vypocet/stravne'
import { naMistni, pasmaCesty } from '../vypocet/pasma'
import { casHranice } from '../vypocet/useky'
import type { Cas, Cesta, Nastaveni } from '../vypocet/typy'
import { chybi, datum, denTydne, hodiny, kdy, penize } from './prvky'
import { Predpisy } from './Predpisy'

type Nazev = (id: string) => string
const PASMA_CR = ['5 až 12\u00a0h', 'nad 12 do 18\u00a0h', 'nad 18\u00a0h'], PODILY = ['1/3 sazby', '2/3 sazby', 'celá sazba']
function procenta(c: Castka) { return `${c.kraceni.krat(zl(100)).text(2).replace(/\.?0+$/, '').replace('.', ',')} %` }

const PODIL_TEXT = [' × 1/3', ' × 2/3', '']
/** „× 24,500 Kč“, u kurzu za více jednotek „÷ 100 × 6,699 Kč“. */
const nasobek = (k: Kurz) => `${k.mnozstvi === '1' ? '' : ` ÷ ${k.mnozstvi}`} × ${k.hodnota} Kč`
const kurzMeny = (v: V, mena: string) => mena === 'CZK' ? null : v.meny.find(m => m.mena === mena)?.kurz ?? (v.zaloha?.mena === mena ? v.zaloha.kurz : null)
/** Přepočet nestandardní měny na koruny i s kurzem a jeho datem. */
export function prepocet(castka: Zlomek, mena: string, v: V): string {
  if (zachovana(mena)) return ''
  const k = kurzMeny(v, mena)
  return k ? `${penize(castka, mena)}${nasobek(k)} (ČNB ${datum(k.datum)}) = ${penize(castka.krat(k.zaJednotku), 'CZK')}` : 'Přepočet na Kč: chybí kurz ČNB'
}
/** Dopočet limitu ubytování i s kurzy, kterými se převádí do měny dokladu. */
function limitText(p: Polozka): string[] {
  const l = p.limit
  if (!l) return []
  const celkem = l.sazba.krat(zl(l.noci)), k = (x: Kurz) => `${nasobek(x)} (ČNB ${datum(x.datum)})`
  const r = [`Doklad ${penize(l.doklad, l.mena)}${l.preruseni.nula ? '' : ` − ${penize(l.preruseni, l.mena)} za přerušení = ${penize(l.doklad.minus(l.preruseni), l.mena)}`}`]
  let t = `Limit ${OBLASTI[l.oblast]}: ${l.noci} × ${cena(l.sazba, l.sazbaMena)} za noc = ${penize(celkem, l.sazbaMena)}`
  if (l.mena !== l.sazbaMena && l.limit) {
    if (l.sazbaMena !== 'CZK') t += `${k(l.kurzLimitu!)} = ${penize(celkem.krat(l.kurzLimitu!.zaJednotku), 'CZK')}`
    if (l.mena !== 'CZK') t += `; v měně dokladu ${penize(l.limit, l.mena)} (${l.kurzDokladu!.mnozstvi} ${l.mena} = ${l.kurzDokladu!.hodnota} Kč, ČNB ${datum(l.kurzDokladu!.datum)})`
  }
  r.push(l.limit ? t : `${t}, pro převod chybí kurz ČNB`)
  if (!l.prekroceni.nula && l.souhlasil) r.push(`Nad limit o ${penize(l.prekroceni, l.mena)}, schválil(a) ${l.souhlasil}`)
  return r
}
const cena = (z: Zlomek, mena: string) => penize(z, mena, z.text().endsWith('.00') ? 0 : 2)
function kraceniText(c: Castka) {
  if (!c.jidel) return ''
  return c.zaklad.nula || !c.castka.nula ? ` × (100 % − ${c.jidel} × ${procenta(c)})` : `, krácení ${c.jidel} × ${procenta(c)} snižuje stravné na nulu`
}

const carka = (s: string) => s.replace('.', ',')
export type Duvod = { text: string; vypocet: string[]; predpis: string; castka: string }
export function duvody(d: VysledekDne, nazev: Nazev, v: V): Duvod[] {
  const r: Duvod[] = []
  const obd = (c: Castka) => `${c.predpis}, ${datum(c.od)} až ${datum(c.do)}`
  if (d.zahr) {
    const z = d.zahr
    r.push({
      text: `Stravné ${nazev(z.stat)}: ${hodiny(d.den.za)} mimo ČR, ${PODILY[z.pasmo]}${z.firemni ? ' (firemní sazba)' : ''}`,
      vypocet: [z.pasmo === 2 && !z.jidel ? `Celá sazba ${penize(z.castka, z.mena)}` : `${cena(z.sazba, z.mena)}${PODIL_TEXT[z.pasmo]}${kraceniText(z)} = ${penize(z.castka, z.mena)}`, prepocet(z.castka, z.mena, v)],
      predpis: `§ 170, ${obd(z)}`, castka: penize(z.castka, z.mena),
    })
    if (!z.kapesne.nula) r.push({
      text: `Kapesné ${carka(z.kapesneProcent)} %`, vypocet: [`${cena(z.sazba, z.mena)}${PODIL_TEXT[z.pasmo]} × ${carka(z.kapesneProcent)} % = ${penize(z.kapesne, z.mena)}`, prepocet(z.kapesne, z.mena, v)],
      predpis: '§ 180, ze stravného před krácením za jídla', castka: penize(z.kapesne, z.mena),
    })
  }
  if (d.tuz) {
    const t = d.tuz, pricteno = !d.zahr && d.den.za > 0
    r.push({
      text: `Stravné ČR: ${hodiny(d.crCelkem)}${d.slouceno ? ' za oba dny dohromady' : pricteno ? `, z toho ${hodiny(d.den.za)} v zahraničí bez nároku` : ''}, pásmo ${PASMA_CR[t.pasmo]}${t.firemni ? ' (firemní sazba)' : ''}`,
      vypocet: [t.jidel ? `${cena(t.sazba, 'CZK')}${kraceniText(t)} = ${penize(t.castka, 'CZK')}` : `Sazba ${penize(t.castka, 'CZK')}, bez krácení`], predpis: `§ 163, ${obd(t)}`, castka: penize(t.castka, 'CZK'),
    })
  }
  if (!r.length) r.push({
    text: d.slouceno ? 'Započteno v předchozím dni (§ 163 odst. 4)' : d.den.cr + d.den.za === 0 ? 'Přerušená cesta, stravné nenáleží' : `${hodiny(d.den.cr + d.den.za)} na cestě, méně než 5 h, stravné nenáleží`, vypocet: [], predpis: '', castka: penize(NULA, 'CZK'),
  })
  return r
}
/** Období platnosti je na tisku, tady by se opakovalo u každého dne. */
const bezObdobi = (s: string) => s.replace(/, \d+\.\s\d+\.\s\d{4} až .*$/, '')
const Vypocet = ({ x }: { x: string[] }) => <>{x.filter(Boolean).map(y => <span class="vypocet">{y}</span>)}</>
const NEZAOKROUHLENO = 'Mezivýsledky se zobrazují na dvě desetinná místa, počítá se ale s přesnými čísly. Konečná částka v korunách se zaokrouhluje na celé koruny nahoru, v cizí měně na dvě desetinná místa.'

/** Vzorec položky a pod ním, z čeho se jeho čísla skládají. */
const Detail = ({ p }: { p: Polozka }) => <>{[p.detail, ...p.rozpis ?? []].filter(Boolean).map(t => <small><Predpisy text={t} /></small>)}</>

const NadLimit = ({ p }: { p: Polozka }) => p.limit && !p.limit.neproplaceno.nula ? <span class="vypocet nadlimit">Nad limit, bez souhlasu se neuznává {penize(p.limit.neproplaceno, p.limit.mena)}</span> : null

function CelkemStravne({ v }: { v: V }) {
  const s = v.stravne
  return <table class="souhrn"><tbody>
    <tr><th scope="row">Tuzemské stravné</th><td>{penize(s.tuz, 'CZK')}</td></tr>
    {s.zahr.map(x => <tr><th scope="row">Zahraniční stravné</th><td>{penize(x.castka, x.mena)}</td></tr>)}
    <tr class="soucet"><th scope="row">Stravné celkem</th><td>{[...(s.tuz.nula && s.zahr.length ? [] : [penize(s.tuz, 'CZK')]), ...s.zahr.map(x => penize(x.castka, x.mena))].join(' + ')}</td></tr>
  </tbody></table>
}

/** Palivo ve více měnách jednou částkou v korunách. Null, když stačí jedna měna nebo chybí kurz. */
export function dohromadyKc(castky: { mena: string; castka: Zlomek }[], v: V): string | null {
  if (castky.length < 2) return null
  const k = castky.map(x => ({ ...x, kurz: kurzMeny(v, x.mena) }))
  if (k.some(x => x.mena !== 'CZK' && !x.kurz)) return null
  const kurzy = k.flatMap(x => x.kurz ? [`${x.kurz.mnozstvi} ${x.mena} = ${x.kurz.hodnota} Kč, ČNB ${datum(x.kurz.datum)}`] : [])
  return `Po přepočtu dohromady ${penize(soucet(k.map(x => x.kurz ? x.castka.krat(x.kurz.zaJednotku) : x.castka)), 'CZK')} (${kurzy.join('; ')})`
}
function CelkemAuto({ v }: { v: V }) {
  return <table class="souhrn"><tbody>{autoCelkem(v.polozky).map(x => <tr><th scope="row">{x.druh === 'km' ? 'Amortizace (náhrada za km)' : 'Pohonné hmoty'}<small>{carka(x.mnozstvi.text(x.druh === 'km' ? 0 : 2))}{' '}{x.jednotka} za celou cestu</small><Vypocet x={[dohromadyKc(x.castky, v) ?? '']} /></th><td>{x.castky.map((y, i) => <div>{i > 0 && '+ '}{penize(y.castka, y.mena)}</div>)}</td></tr>)}</tbody></table>
}
const AUTO_NADPIS = 'Vlastní auto celkem za cestu', AUTO_POZNAMKA = 'Tyto částky už jsou započtené v souhrnu výše.'

function skoc(pole: string) {
  const e = document.getElementById(`pole-${pole}`) ?? document.getElementById(`pole-cas-${pole}`)
  if (!e) return
  e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  e.querySelector<HTMLElement>('input,select,button')?.focus({ preventScroll: true })
}

/** Konečné částky, každá měna zvlášť. */
export function vyplata(v: V): { popis: string; castka: string }[] {
  return v.vyplata.map(({ mena, castka }) => !castka ? { popis: `K výplatě v ${mena === 'CZK' ? 'Kč' : mena}`, castka: 'chybí kurz' }
    : { popis: castka.zaporne ? 'Zaměstnanec vrací' : v.zaloha?.mena === mena ? 'Doplatek zaměstnanci' : 'K výplatě', castka: penize(castka.abs(), mena, mena === 'CZK' ? 0 : 2) })
}
export const vyplataText = (v: V) => vyplata(v).map(x => x.popis === 'Zaměstnanec vrací' ? `vrací ${x.castka}` : x.castka).join(' + ')

/** Orientační hodnota v korunách s použitými kurzy. */
function Kontrola({ v }: { v: V }) {
  const cizi = v.meny.filter(m => m.mena !== 'CZK')
  if (!cizi.length) return null
  const chybi = cizi.filter(m => !m.kurz)
  return <><h3>Kontrolní přepočet na Kč</h3>
    <p class="napoveda">Jen pro kontrolu, před odečtením zálohy. Vyplácí se v měnách uvedených u konečné částky. Kurz ČNB pro {datum(v.denKurzu)}, {v.duvodKurzu}.</p>
    <table class="souhrn"><tbody>
      {v.meny.map(m => <tr><th scope="row">{penize(m.castka, m.mena)}{' '}{m.kurz && m.mena !== 'CZK' && <Vypocet x={[`${m.kurz.mnozstvi} ${m.mena} = ${m.kurz.hodnota} Kč (ČNB ${datum(m.kurz.datum)}${m.kurz.rucni ? ', opsaný ručně' : ''})`]} />}</th><td>{m.kc ? penize(m.kc, 'CZK') : 'chybí kurz'}</td></tr>)}
      {v.celkemKc && !chybi.length && <tr class="soucet"><th scope="row">Celkem v Kč</th><td>{penize(v.celkemKc, 'CZK')}</td></tr>}
    </tbody></table></>
}

/** `children` jsou tlačítka: patří hned pod výsledek, ne až za dlouhý rozpis. */
export function Vysledek({ v, nazev, children }: { v: V; nazev: Nazev; children?: ComponentChildren }) {
  const chyby = v.zpravy.filter(z => z.chyba)
  if (chyby.length) {
    const opravit = chyby.filter(z => !chybi(z)), doplnit = chyby.filter(chybi)
    const seznam = (z: typeof chyby) => <ul>{z.map(x => <li>{x.pole === 'vypocet' ? x.text : <button type="button" class="odkaz" onClick={() => skoc(x.pole)}>{x.text}</button>}</li>)}</ul>
    return <div class="vysledek"><h2>Vyúčtování</h2>
      {opravit.length > 0 && <div class="opravit"><h3>Je potřeba opravit</h3>{seznam(opravit)}</div>}
      {doplnit.length > 0 && <div class="doplnit"><h3>Zbývá doplnit</h3>{seznam(doplnit)}</div>}
      {children}
    </div>
  }
  const pozor = v.zpravy.filter(z => !z.chyba && !z.limit), nadLimit = v.zpravy.filter(z => z.limit)
  return <div class="vysledek"><h2>Vyúčtování</h2>
    <div class="hlavni" aria-live="polite">{vyplata(v).map(x => <p><span>{x.popis}</span><strong>{x.castka}</strong></p>)}</div>
    {nadLimit.length > 0 && <div class="nad" role="alert"><h3>Překročený limit ubytování</h3><ul>{nadLimit.map(x => <li><button type="button" class="odkaz" onClick={() => skoc(x.pole)}>{x.text}</button></li>)}</ul></div>}
    {pozor.length > 0 && <div class="overit"><h3>Zkontrolujte</h3><ul>{pozor.map(x => <li><button type="button" class="odkaz" onClick={() => skoc(x.pole)}>{x.text}</button></li>)}</ul></div>}
    {v.podleZakona && <p class="overit">Počítá se firemní sazbou cílového státu. Podle zákona by zahraniční stravné bylo {v.podleZakona.map(x => penize(x.castka, x.mena)).join(' + ') || 'nulové'}.</p>}
    {children}
    <h3>Stravné po dnech</h3>
    <ol class="dny">{v.dny.map((d, i) => <>
      {i > 0 && d.den.datum.slice(0, 4) !== v.dny[i - 1].den.datum.slice(0, 4) && <li class="predel">Od 1. 1. {d.den.datum.slice(0, 4)} nové sazby</li>}
      <li><strong>{denTydne(d.den.datum)} {datum(d.den.datum)}</strong>
        {duvody(d, nazev, v).map(x => <div class="duvod"><span><Predpisy text={x.text} /><Vypocet x={x.vypocet} />{x.predpis && <small><Predpisy text={bezObdobi(x.predpis)} /></small>}</span><b>{x.castka}</b></div>)}</li></>)}</ol>
    <h3>Stravné celkem</h3><CelkemStravne v={v} />
    <h3>Souhrn všech náhrad</h3>
    <table class="souhrn"><tbody>
      {v.polozky.map(p => <tr><th scope="row">{p.popis}<Detail p={p} /><Vypocet x={limitText(p)} /><NadLimit p={p} /><Vypocet x={[prepocet(p.castka, p.mena, v)]} /></th><td>{penize(p.castka, p.mena)}</td></tr>)}
      {v.meny.length > 0 && v.meny.map(m => <tr class="soucet"><th scope="row">Celkem v {m.mena === 'CZK' ? 'Kč' : m.mena}{!zachovana(m.mena) && <small>přepočte se na koruny</small>}</th><td>{penize(m.castka, m.mena)}</td></tr>)}
      {v.zaloha && <tr><th scope="row">Záloha<Vypocet x={[prepocet(v.zaloha.castka, v.zaloha.mena, v)]} /></th><td>−{penize(v.zaloha.castka, v.zaloha.mena)}</td></tr>}
    </tbody></table>
    {autoCelkem(v.polozky).length > 0 && <><h3>{AUTO_NADPIS}</h3><CelkemAuto v={v} /><p class="napoveda">{AUTO_POZNAMKA}</p></>}
    <Kontrola v={v} />
    <p class="napoveda">{NEZAOKROUHLENO}</p>
  </div>
}

export function Tisk({ c, v, n, nazev }: { c: Cesta; v: V; n: Nastaveni; nazev: Nazev }) {
  if (v.zpravy.some(z => z.chyba)) return <div class="tisk"><p>Vyúčtování není úplné. Nejdřív doplňte chybějící údaje.</p></div>
  const pasma = pasmaCesty(c)
  let mistni = false
  const kdyKde = (klic: string, x: Cas) => {
    const z = pasma.get(klic)?.mistni, m = z ? naMistni(x, z) : x
    if (!z || (m.d === x.d && m.t === x.t)) return kdy(x)
    mistni = true
    return `${kdy(x)} (místní ${m.d === x.d ? '' : `${datum(m.d)} `}${m.t})`
  }
  const trasa: [string, string][] = [[`Odjezd ${c.start.misto}`, kdy(c.start.cas)]]
  for (const s of ['tam', 'zpet'] as const) {
    const S = s === 'tam' ? 'Tam' : 'Zpet'
    if (s === 'zpet') trasa.push([`Odjezd zpět ${c.zpet.misto || c.cil.misto}`, kdyKde('zpet', c.zpet.cas)])
    if (c.zahranicni) {
      if (c[`doprava${S}`] === 'letadlo') for (const l of c[`lety${S}`]) trasa.push([`Let, přistání: ${nazev(l.stat || c.cilStat)}`, `${kdyKde(`${l.id}-odlet`, l.odlet)} – ${kdyKde(`${l.id}-prilet`, l.prilet)}`])
      else c[`hranice${S}`].forEach((h, i) => trasa.push([`Hranice, vjezd: ${nazev(h.stat || c.cilStat)}`, kdyKde(h.id, casHranice(c, s, i, n)) + (h.odhad ? ' (odhad)' : '')]))
    }
    if (s === 'tam') trasa.push([`Příjezd ${c.cil.misto}`, kdyKde('cil', c.cil.cas)])
  }
  trasa.push([`Návrat ${c.konec.misto || c.start.misto}`, kdy(c.konec.cas)])
  for (const p of c.preruseni) trasa.push([`Přerušení${p.duvod ? `: ${p.duvod}` : ''}`, `${kdyKde(`${p.id}-od`, p.od)} – ${kdyKde(`${p.id}-do`, p.do)}`])
  return <div class="tisk">
    <h1>Vyúčtování pracovní cesty</h1>
    {c.cislo && <p class="cislo-prikazu">Cestovní příkaz č. <strong>{c.cislo}</strong></p>}
    <table><tbody><tr><th>Zaměstnanec</th><td>{c.jmeno}</td><th>Účel</th><td>{c.ucel}</td></tr>{c.zahranicni && <tr><th>Cílový stát</th><td colSpan={3}>{nazev(c.cilStat)}</td></tr>}{c.zahranicni && c.kapesne.schvaleno && <tr><th>Kapesné schválil</th><td colSpan={3}>{c.kapesne.schvalil}</td></tr>}</tbody></table>
    <h2>Průběh cesty</h2><table><tbody>{trasa.map(([a, b]) => <tr><td>{a}</td><td>{b}</td></tr>)}</tbody></table>{mistni && <p class="napoveda">Časy jsou v českém čase, v závorce je místní.</p>}
    <h2>Stravné po dnech</h2><table><tbody>{v.dny.flatMap(d => duvody(d, nazev, v).map((x, i) => <tr><td>{i ? '' : datum(d.den.datum)}</td><td><Predpisy text={x.text} /><br /><Vypocet x={x.vypocet} /></td><td class="p">{x.castka}</td></tr>))}</tbody></table>
    <p class="napoveda">Podle: <Predpisy text={[...new Set(v.dny.flatMap(d => duvody(d, nazev, v).map(x => x.predpis)).filter(Boolean))].join('; ')} /></p>
    <h2>Stravné celkem</h2><CelkemStravne v={v} />
    <h2>Souhrn všech náhrad</h2><table><tbody>
      {v.polozky.map(p => <tr><td>{p.popis}<Detail p={p} /><Vypocet x={limitText(p)} /><NadLimit p={p} /><Vypocet x={[prepocet(p.castka, p.mena, v)]} /></td><td class="p">{penize(p.castka, p.mena)}</td></tr>)}
      {v.zaloha && <tr><td>Záloha vyplacená {datum(c.zaloha.datum)}<Vypocet x={[prepocet(v.zaloha.castka, v.zaloha.mena, v)]} /></td><td class="p">−{penize(v.zaloha.castka, v.zaloha.mena)}</td></tr>}
      {vyplata(v).map(x => <tr class="k"><th>{x.popis}</th><td class="p"><strong>{x.castka}</strong></td></tr>)}</tbody></table>
    {autoCelkem(v.polozky).length > 0 && <><h2>{AUTO_NADPIS}</h2><CelkemAuto v={v} /><p class="napoveda">{AUTO_POZNAMKA}</p></>}
    <Kontrola v={v} />
    <p class="napoveda">{NEZAOKROUHLENO}</p>
    <div class="podpisy"><p>Datum a podpis zaměstnance</p><p>Datum a podpis schvalujícího</p></div>
  </div>
}
