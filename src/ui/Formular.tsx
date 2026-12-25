import { useState } from 'preact/hooks'
import type { Vysledek } from '../vypocet/cesta'
import { VYDAJE } from '../vypocet/cesta'
import { ctiVlozeny, najdiKurz, type Listky } from '../vypocet/meny'
import { VYCHOZI_UCEL, bezCasu, novaHranice, noveId, novyLet } from '../vypocet/nova'
import { navaz, zmenDopravuTam } from '../vypocet/navaznost'
import { casy, naMistni, pasmaCesty, type Pasmo } from '../vypocet/pasma'
import { casHranice, dny } from '../vypocet/useky'
import type { Sazby } from '../vypocet/sazby'
import { stravne } from '../vypocet/stravne'
import { PROCENTA_KAPESNEHO } from '../vypocet/typy'
import { NULA, naCislo } from '../vypocet/zlomek'
import { OBLASTI, limitUbytovani, menaLimitu, oblast } from '../vypocet/ubytovani'
import type { Auto, Cas, Cesta, Oblast, Doprava, DruhVydaje, Nastaveni, Palivo } from '../vypocet/typy'
import { Mena, Stat } from './Naseptavac'
import { Datum, DatumCas, Hlasky, Odebrat, Prepinac, Sekce, Text, VRadku, Vyber, Zaskrtni, datum, denTydne, hodiny, penize, type Potvrzeni } from './prvky'

type Uprav = (f: (c: Cesta) => void) => void
type Staty = { id: string; nazev: string }[]
type P = { c: Cesta; uprav: Uprav; n: Nastaveni; staty: Staty; v: Vysledek; listky: Listky; vlozListky: (l: Listky) => void; sazby: Sazby; pasma: Map<string, Pasmo> }

const DOPRAVA: [string, string][] = [['auto', 'Auto'], ['vlak', 'Vlak'], ['autobus', 'Autobus'], ['letadlo', 'Letadlo']]
export const VOZIDLA: [string, string][] = [['osobni', 'Osobní auto'], ['jednostopa', 'Motocykl nebo tříkolka'], ['nakladni', 'Nákladní auto, autobus, traktor']]
export const PALIVA: [string, string][] = [['ba95', 'Benzin 95'], ['ba98', 'Benzin 98'], ['nafta', 'Nafta'], ['elektrina_kwh', 'Elektřina'], ['jine', 'LPG, CNG, jiné']]

function CasPole({ p, ...x }: { potvrd?: Potvrzeni; p: P; klic: string; odhad?: boolean; popis: string; hodnota: Cas; zmena: (c: Cas) => void; pole?: string }) {
  return <DatumCas {...x} pasmo={p.pasma.get(x.klic)} zmenaPasma={z => p.uprav(c => { const k = casy(c).find(y => y.klic === x.klic); k?.nastav({ ...k.cas, ...z }) })} />
}
function Trasa({ smer, ...p }: P & { smer: 'tam' | 'zpet' }) {
  const { c, uprav, n, staty } = p
  const S = smer === 'tam' ? 'Tam' : 'Zpet'
  if (!c.zahranicni) return null
  if (c[`doprava${S}`] === 'letadlo') {
    const k = `lety${S}` as const, lety = c[k]
    return <div class="radky">{lety.map((l, i) => {
      const posledni = i === lety.length - 1
      return <div class="radek" key={l.id} id={`pole-let-${l.id}`}>
        <CasPole p={p} popis="Odlet" klic={`${l.id}-odlet`} hodnota={l.odlet} zmena={x => uprav(c => { c[k][i].odlet = x; navaz(c, `${l.id}-odlet`, n) })} />
        <CasPole p={p} popis="Přílet" klic={`${l.id}-prilet`} hodnota={l.prilet} zmena={x => uprav(c => { c[k][i].prilet = x; navaz(c, `${l.id}-prilet`, n) })} />
        {smer === 'zpet' && posledni ? <VRadku><p class="pevne">Přílet do ČR</p></VRadku>
          : <Stat popis="Přistání ve státě" staty={staty} hodnota={l.stat} prazdny={posledni ? 'cílový stát' : 'vyberte stát'} zmena={x => uprav(c => { c[k][i].stat = x })} />}
        {lety.length > 1 && !(smer === 'zpet' && posledni) && <Odebrat co="let" akce={() => uprav(c => { c[k].splice(i, 1) })} />}
        <Hlasky pole={`let-${l.id}`} />
      </div>
    })}
      <div class="tlacitka">
      {smer === 'zpet' && lety.length === 1 && c.letyTam.length > 1 && c.dopravaTam === 'letadlo' &&
        <button type="button" onClick={() => uprav(c => { c.letyZpet = [...c.letyTam.slice(0, -1).reverse().map(y => novyLet(y.stat)), c.letyZpet.at(-1)!]; navaz(c, 'zpet', n) })}>Zpět stejnou trasou</button>}
      <button type="button" onClick={() => uprav(c => { const x = novyLet(), j = smer === 'tam' ? c[k].length : c[k].length - 1; c[k].splice(j, 0, x); navaz(c, j ? `${c[k][j - 1].id}-prilet` : 'zpet', n) })}>Přidat přestup</button></div>
    </div>
  }
  const k = `hranice${S}` as const, h = c[k]
  return <div class="radky">{h.map((x, i) => {
    const posledni = i === h.length - 1, ceska = smer === 'tam' ? i === 0 : posledni
    const cas = casHranice(c, smer, i, n)
    return <div class="radek" key={x.id} id={`pole-hranice-${x.id}`}>
      <CasPole p={p} popis={ceska ? 'Přechod české hranice' : 'Přechod další hranice'} klic={x.id} odhad={x.odhad} potvrd={x.odhad && cas.d ? { text: smer === 'tam' ? 'Odhad podle odjezdu.' : 'Odhad podle návratu.', akce: () => uprav(c => { c[k][i].cas = cas; c[k][i].odhad = false }) } : undefined} hodnota={cas} zmena={v => uprav(c => { c[k][i].cas = v; c[k][i].odhad = false; navaz(c, x.id, n) })} />
      {smer === 'zpet' && posledni ? <VRadku><p class="pevne">Vjezd do ČR</p></VRadku>
        : <Stat popis="Vjezd do státu" staty={staty} hodnota={x.stat} prazdny={smer === 'tam' && posledni ? 'cílový stát' : 'vyberte stát'} zmena={v => uprav(c => { c[k][i].stat = v })} />}
      {!ceska && <Odebrat co="hranici" akce={() => uprav(c => { c[k].splice(i, 1) })} />}
      <Hlasky pole={`hranice-${x.id}`} />
    </div>
  })}
    <div class="tlacitka">
      <button type="button" onClick={() => uprav(c => { const x = novaHranice(), j = smer === 'tam' ? c[k].length : c[k].length - 1; c[k].splice(j, 0, x); navaz(c, smer === 'tam' ? (c[k][j - 1].odhad ? 'start' : c[k][j - 1].id) : j ? c[k][j - 1].id : 'zpet', n) })}>Přidat další hranici</button>
      {smer === 'zpet' && h.length === 1 && c.hraniceTam.length > 1 && c.dopravaTam !== 'letadlo' &&
        <button type="button" onClick={() => uprav(c => { c.hraniceZpet = [...c.hraniceTam.slice(0, -1).reverse().map(y => novaHranice(y.stat)), c.hraniceZpet.at(-1)!]; navaz(c, 'zpet', n) })}>Zpět stejnou trasou</button>}
    </div>
  </div>
}

function Dny(p: P) {
  const { c, uprav, v, n, staty } = p
  const d = dny(c, n)
  if (!d.length) return <p class="uvod">Dny se objeví po vyplnění začátku a konce cesty.</p>
  const J = [['s', 'Snídaně'], ['o', 'Oběd'], ['v', 'Večeře']] as const
  const snidane = d.slice(1).every(x => c.jidla[x.datum]?.s)
  const zona = p.pasma.get('cil')?.mistni, pulnoc = zona && naMistni({ d: d[d.length > 1 ? 1 : 0].datum, t: '00:00' }, zona)
  return <>
    {pulnoc && pulnoc.t !== '00:00' && <p class="hlaska">Dny se počítají podle českého času. Česká půlnoc je v cíli v {pulnoc.t.replace(/^0/, '')}. {pulnoc.t >= '12:00' ? 'Jídla po této hodině zaškrtněte až k následujícímu dni.' : 'Jídla před touto hodinou zaškrtněte k předchozímu dni.'}</p>}
    {d.length > 1 && <button type="button" onClick={() => uprav(c => { for (const x of d.slice(1)) (c.jidla[x.datum] ??= {}).s = !snidane })}>{snidane ? 'Zrušit snídaně' : 'Snídaně každý den kromě prvního'}</button>}
    <Hlasky pole="jidla" />
    <div class="tabulka" id="pole-jidla"><table class="jidla"><thead><tr><th scope="col">Den</th>{J.map(j => <th scope="col">{j[1]}</th>)}</tr></thead><tbody>
      {d.map((x, i) => {
        const smiseny = x.cr > 0 && x.za > 0, volno = x.cr + x.za === 0, vd = v.dny[i]
        return <tr key={x.datum}>
          <th scope="row">{denTydne(x.datum)} {datum(x.datum)}
            <span class="drobne">{volno ? 'přerušeno' : [x.cr ? `ČR ${hodiny(x.cr)}` : '', x.za ? `zahraničí ${hodiny(x.za)}` : ''].filter(Boolean).join(', ')}</span>
            {vd?.volbaStatu && <label class="drobne">Sazba státu <select value={vd.zahr?.stat} onChange={e => { const s = e.currentTarget.value; uprav(c => { c.statDne[x.datum] = s }) }}>
              {[...new Set([...(n.tranzitCil ? Object.keys(x.staty) : vd.shoda), vd.zahr!.stat])].map(s => <option value={s} selected={s === vd.zahr?.stat}>{staty.find(y => y.id === s)?.nazev ?? s}</option>)}</select></label>}
          </th>
          {J.map(([k, t]) => {
            const j = c.jidla[x.datum] ?? {}
            return <td><label class="jidlo"><input type="checkbox" disabled={volno} checked={!!j[k] && !volno} aria-label={`${t} ${datum(x.datum)}`} onChange={e => { const z = e.currentTarget.checked; uprav(c => { (c.jidla[x.datum] ??= {})[k] = z }) }} /></label>
              {smiseny && j[k] && <select aria-label={`${t}, kde`} value={j[`${k}Kde`] ?? 'za'} onChange={e => { const z = e.currentTarget.value as 'cz' | 'za'; uprav(c => { c.jidla[x.datum][`${k}Kde`] = z }) }}><option value="za" selected={j[`${k}Kde`] !== 'cz'}>zahraničí</option><option value="cz" selected={j[`${k}Kde`] === 'cz'}>ČR</option></select>}</td>
          })}
        </tr>
      })}
    </tbody></table></div>
  </>
}

function VlastniAuto({ c, uprav }: P) {
  const a = c.auto
  const z = (f: (a: Auto) => void) => uprav(c => f(c.auto))
  const jednotka = a.palivo === 'elektrina_kwh' ? 'kWh' : 'l'
  return <>
    <Zaskrtni popis="Zaměstnanec jel vlastním autem" hodnota={a.pouzito} zmena={v => uprav(c => {
      c.auto.pouzito = v
      if (v && !c.auto.jizdy.length) c.auto.jizdy = [{ id: noveId(), datum: c.start.cas.d, popis: 'Cesta tam', km: '', kmZahr: '' }, { id: noveId(), datum: c.konec.cas.d || c.zpet.cas.d, popis: 'Cesta zpět', km: '', kmZahr: '', kmAuto: true }]
    })} />
    {a.pouzito && <>
      <Prepinac popis="Auto použil" hodnota={a.rezim} zmena={v => z(a => { a.rezim = v as Auto['rezim'] })} moznosti={[['zadost', 'na žádost zaměstnavatele'], ['souhlas', 'jen s jeho souhlasem']]} />
      {a.rezim === 'souhlas' ? <Text popis="Cena jízdného určeným vlakem nebo autobusem (Kč)" cislo pole="auto-jizdne" hodnota={a.jizdne} zmena={v => z(a => { a.jizdne = v })} napoveda="Při pouhém souhlasu náleží cena jízdného, ne náhrada za kilometry." /> : <>
        <div class="mrizka">
          <Vyber popis="Vozidlo" moznosti={VOZIDLA} hodnota={a.vozidlo} zmena={v => z(a => { a.vozidlo = v as Auto['vozidlo'] })} />
          <Vyber popis="Palivo" moznosti={PALIVA} hodnota={a.palivo} zmena={v => z(a => { a.palivo = v as Palivo })} />
          <Text popis={`Spotřeba (${jednotka} na 100 km)`} cislo pole="auto-spotreba" hodnota={a.spotreba} zmena={v => z(a => { a.spotreba = v })} napoveda="Z technického průkazu, kombinovaný provoz." />
        </div>
        <Zaskrtni popis="S přívěsem" hodnota={a.prives} zmena={v => z(a => { a.prives = v })} />
        <div class="radky" id="pole-auto-jizdy">{a.jizdy.map((j, i) => <div class="radek" key={j.id} id={`pole-jizda-${j.id}`}>
          <Datum popis="Datum jízdy" hodnota={j.datum} zmena={v => z(a => { a.jizdy[i].datum = v })} />
          <Text popis="Popis" hodnota={j.popis} zmena={v => z(a => { a.jizdy[i].popis = v })} />
          <Text popis={c.zahranicni ? 'Km v ČR' : 'Kilometry'} cislo doplneno={j.kmAuto} potvrd={j.kmAuto && (j.km || j.kmZahr) ? { text: 'Stejně jako cesta tam.', akce: () => z(a => { delete a.jizdy[i].kmAuto }) } : undefined} hodnota={j.km} zmena={v => z(a => { a.jizdy[i].km = v; delete a.jizdy[i].kmAuto })} />
          {c.zahranicni && <Text popis="Km v zahraničí" cislo doplneno={j.kmAuto} hodnota={j.kmZahr} zmena={v => z(a => { a.jizdy[i].kmZahr = v; delete a.jizdy[i].kmAuto })} />}
          <Odebrat co="jízdu" akce={() => z(a => { a.jizdy.splice(i, 1) })} />
          <Hlasky pole={`jizda-${j.id}`} />
        </div>)}
          <button type="button" onClick={() => z(a => { a.jizdy.push({ id: noveId(), datum: c.start.cas.d, popis: '', km: '', kmZahr: '' }) })}>Přidat jízdu</button></div>
        <div class="mrizka">
          <Text popis={`Cena paliva z dokladu v ČR (Kč za ${jednotka})`} pole="auto-dokladyCR" hodnota={a.dokladyCR} zmena={v => z(a => { a.dokladyCR = v })} napoveda="Bez dokladu nechte prázdné, použije se cena z vyhlášky. Více cen oddělte středníkem." />
          {c.zahranicni && <Text popis={`Cena paliva z dokladu v zahraničí (za ${jednotka})`} pole="auto-dokladyZahr" hodnota={a.dokladyZahr} zmena={v => z(a => { a.dokladyZahr = v })} />}
          {c.zahranicni && <Mena popis="Měna zahraničního dokladu" hodnota={a.menaZahr} zmena={v => z(a => { a.menaZahr = v })} />}
        </div></>}
    </>}
  </>
}

const moznostiKapesneho: [string, string][] = PROCENTA_KAPESNEHO.map(p => [p, `${p} %`])
/** Nabídka procent s možností dopsat vlastní hodnotu. */
function Procento({ popis, pole, hodnota, zmena, prvni, navic = [] }: { popis: string; pole: string; hodnota: string; zmena: (v: string) => void; prvni: string; navic?: [string, string][] }) {
  const moznosti: [string, string][] = [['', prvni], ...moznostiKapesneho, ...navic, ['jine', 'jiné, dopíšu']]
  const [dopisuje, setDopisuje] = useState(!!hodnota && !moznosti.some(m => m[0] === hodnota))
  return <div class="procento">
    <Vyber popis={popis} pole={dopisuje ? undefined : pole} hodnota={dopisuje ? 'jine' : hodnota} moznosti={moznosti} zmena={v => { setDopisuje(v === 'jine'); zmena(v === 'jine' ? '' : v) }} />
    {dopisuje && <Text popis="Vlastní procento (%)" cislo pole={pole} hodnota={hodnota} zmena={zmena} />}
  </div>
}
function KapesneCesty({ c, uprav, n, staty, sazby }: P) {
  const k = c.kapesne
  // Počítá se zvlášť, aby státy nezmizely, když ve formuláři něco chybí.
  let zeme: string[] = []
  try { zeme = [...new Set(stravne(c, n, sazby).flatMap(d => d.zahr ? [d.zahr.stat] : []).concat(Object.keys(k.staty)))] } catch { /* chybějící sazby hlásí výsledek */ }
  return <>
    <Zaskrtni popis="Kapesné bylo schválené před cestou" hodnota={k.schvaleno} zmena={v => uprav(c => { c.kapesne.schvaleno = v })} />
    {k.schvaleno && <>
      <div class="mrizka">
        <Text popis="Kdo kapesné schválil" pole="kapesne-schvalil" hodnota={k.schvalil} zmena={v => uprav(c => { c.kapesne.schvalil = v })} />
        <Procento popis="Výše kapesného" pole="kapesne-procento" prvni="vyberte procento" hodnota={k.procento} zmena={v => uprav(c => { c.kapesne.procento = v })} />
      </div>
      {zeme.length > 1 && <><p class="uvod">Cesta má dny s různými státy. Pokud je pro některý schválené jiné procento, změňte ho tady.</p>
        <div class="mrizka">{zeme.map(s => <Procento key={s} popis={staty.find(y => y.id === s)?.nazev ?? s} pole={`kapesne-stat-${s}`} hodnota={k.staty[s] ?? ''} prvni={k.procento ? `stejně, ${k.procento} %` : 'stejně'} navic={[['0', 'bez kapesného']]}
          zmena={v => uprav(c => { if (v) c.kapesne.staty[s] = v; else delete c.kapesne.staty[s] })} />)}</div></>}
    </>}
  </>
}

const PRIKLADY: Record<DruhVydaje, string> = { jizdne: 'taxi z letiště', ubytovani: 'název hotelu', mhd: 'jízdenky na 3 dny', vedlejsi: 'parkování' }
function Vydaje({ c, uprav, n, listky }: P) {
  return <div class="radky">{c.vydaje.map((x, i) => {
    const z = (f: (y: Cesta['vydaje'][number]) => void) => uprav(c => f(c.vydaje[i]))
    // Počítá se přímo tady, aby částka zčervenala, i když zbytek formuláře ještě není vyplněný.
    const ok = (s: string) => { const q = naCislo(s); return !!q && !q.zaporne }
    const bez = c.preruseni.length && !n.hotelPriPreruseni && ok(x.zaPreruseni) ? naCislo(x.zaPreruseni)! : NULA
    const l = x.druh === 'ubytovani' && ok(x.castka) && /^[1-9]\d{0,2}$/.test(x.noci.trim()) && ok(n.limity[oblast(x, c)]) ? limitUbytovani(x, bez, c, n, m => najdiKurz(m, c, listky)) : null
    const nad = !!l && !l.prekroceni.nula
    return <div class="radek" key={x.id} id={`pole-vydaj-${x.id}`}>
      <Vyber popis="Druh" moznosti={Object.entries(VYDAJE)} hodnota={x.druh} zmena={v => z(y => { y.druh = v as DruhVydaje; if (v === 'ubytovani' && !y.noci) y.nociAuto = true })} />
      <Text popis="Popis" placeholder={PRIKLADY[x.druh]} hodnota={x.popis} zmena={v => z(y => { y.popis = v })} />
      <Text popis="Částka" cislo cervene={nad && !l!.souhlasil} hodnota={x.castka} zmena={v => z(y => { y.castka = v })} />
      <Mena popis="Měna" hodnota={x.mena} zmena={v => z(y => { y.mena = v })} />
      {x.druh === 'ubytovani' && <>
        <Text popis={c.preruseni.length && !n.hotelPriPreruseni ? 'Počet nocí bez přerušení' : 'Počet nocí'} cislo doplneno={x.nociAuto} potvrd={x.nociAuto && x.noci ? { text: 'Podle délky cesty.', akce: () => z(y => { delete y.nociAuto }) } : undefined} hodnota={x.noci} zmena={v => z(y => { y.noci = v; delete y.nociAuto })} />
        <Vyber popis="Limit za noc" hodnota={x.oblast || oblast(x, c)} zmena={v => z(y => { y.oblast = v as Oblast })} moznosti={(Object.keys(OBLASTI) as Oblast[]).map(o => [o, `${OBLASTI[o]}, ${n.limity[o]} ${menaLimitu(o) === 'CZK' ? 'Kč' : 'EUR'}`])} />
      </>}
      {x.druh === 'ubytovani' && c.preruseni.length > 0 && !n.hotelPriPreruseni && <Text popis="Z toho za přerušení" cislo hodnota={x.zaPreruseni} zmena={v => z(y => { y.zaPreruseni = v })} />}
      {nad && <div class="souhlas">
        <p class={l!.souhlasil ? '' : 'nadlimit'}>Nad limit o {penize(l!.prekroceni, x.mena)} (limit {penize(l!.limit!, x.mena)}){l!.souhlasil && ', schváleno, proplatí se celá částka'}</p>
        <Zaskrtni popis="Nadřízený s vyšší cenou souhlasil" hodnota={x.souhlas} zmena={v => z(y => { y.souhlas = v })} />
        {x.souhlas && <Text popis="Kdo souhlasil" hodnota={x.souhlasil} zmena={v => z(y => { y.souhlasil = v })} />}
      </div>}
      <Odebrat co="výdaj" akce={() => uprav(c => { c.vydaje.splice(i, 1) })} />
      <Hlasky pole={`vydaj-${x.id}`} />
    </div>
  })}
    <div class="tlacitka">{(Object.entries(VYDAJE) as [DruhVydaje, string][]).map(([d, t]) =>
      <button type="button" onClick={() => uprav(c => { c.vydaje.push({ id: noveId(), druh: d, popis: '', datum: '', castka: '', mena: c.vydaje.at(-1)?.mena ?? 'CZK', zaPreruseni: '', noci: '', oblast: '', souhlas: false, souhlasil: '', ...(d === 'ubytovani' && { nociAuto: true }) }) })}>+ {t}</button>)}</div>
  </div>
}

function Kurzy({ c, uprav, v, listky, vlozListky }: P) {
  const [vlozeno, setVlozeno] = useState('')
  const meny = [...new Set([...v.potrebneMeny, ...v.meny.map(m => m.mena), ...Object.keys(c.kurzy).filter(m => c.kurzy[m].kurz && c.kurzy[m].datum === v.denKurzu)])].filter(m => m !== 'CZK')
  if (!meny.length) return <p class="uvod">Kurz bude potřeba, až vznikne částka v cizí měně.</p>
  const [r, m, d] = v.denKurzu.split('-')
  const nezname = meny.filter(x => !najdiKurz(x, c, listky)), nutne = (x: string) => v.potrebneMeny.includes(x)
  return <>
    <p class="uvod">Koruny, eura, dolary, libry, švýcarské franky a norské koruny se vyplácejí ve své měně. Ostatní měny se převádějí na koruny.</p>
    <p class="uvod">Vždy se použije kurz ČNB pro {datum(v.denKurzu)} ({v.duvodKurzu}). O víkendu a ve svátek platí poslední předtím vyhlášený.</p>
    <div class="radky">{meny.map(x => {
      const k = najdiKurz(x, c, listky)
      if (k && !k.rucni) return <p key={x} id={`pole-kurz-${x}`}><strong>{k.mnozstvi} {x} = {k.hodnota} Kč</strong> <span class="drobne">ČNB, vyhlášený {datum(k.datum)}</span></p>
      const ru = c.kurzy[x]?.datum === v.denKurzu ? c.kurzy[x] : { kurz: '', mnozstvi: '1', datum: v.denKurzu }
      return <div class="radek" key={x} id={`pole-kurz-${x}`}>
        <Text popis={`Kurz ČNB pro ${datum(v.denKurzu)} (Kč)`} napoveda={nutne(x) ? 'Bez kurzu nejde výplatu dopočítat.' : 'Nepovinné, jen pro kontrolní přepočet.'} cislo hodnota={ru.kurz} zmena={y => uprav(c => { c.kurzy[x] = { ...ru, kurz: y } })} />
        <Text popis={`za kolik ${x}`} cislo hodnota={ru.mnozstvi} zmena={y => uprav(c => { c.kurzy[x] = { ...ru, mnozstvi: y } })} />
        <Hlasky pole={`kurz-${x}`} />
      </div>
    })}</div>
    {nezname.length > 0 && <div class="vlozit">
      <p>Otevřete <a target="_blank" rel="noreferrer" href={`https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt?date=${d}.${m}.${r}`}>kurzovní lístek ČNB pro {datum(v.denKurzu)}</a>, zkopírujte celý text a vložte ho sem. Nebo kurz opište do pole výše.</p>
      <textarea rows={3} aria-label="Text kurzovního lístku" value="" onInput={e => {
        const l = ctiVlozeny(e.currentTarget.value); e.currentTarget.value = ''
        if (!l) { setVlozeno('Text se nepodařilo přečíst. Zkopírujte celou stránku i s datem na prvním řádku.'); return }
        // Vyžádaný den může být svátek. Lístek ČNB pak nese datum posledního vyhlášení.
        vlozListky(l); const dny = Object.keys(l)
        setVlozeno(dny.length > 1 ? `Načteno ${dny.length} dnů.` : `Načten lístek z ${datum(dny[0])}.`)
      }} />
    </div>}
    {vlozeno && <p class="hlaska" role="status">{vlozeno}{nezname.length > 0 && ` Pro ${datum(v.denKurzu)} ale kurz stále chybí, zkontrolujte datum lístku.`}</p>}
  </>
}

export function Formular(q: Omit<P, 'pasma'>) {
  const pasma = pasmaCesty(q.c), p: P = { ...q, pasma }
  const { c, uprav, staty, n } = p
  const zahr = c.zahranicni
  const bod = (k: 'start' | 'cil' | 'zpet' | 'konec', popisMista: string, popisCasu: string, zaloha = '') => <>
    <Text popis={popisMista} hodnota={c[k].misto} placeholder={zaloha} navrh zmena={v => uprav(c => { c[k].misto = v })} />
    <CasPole p={p} popis={popisCasu} pole={k} klic={k} hodnota={c[k].cas} zmena={(x: Cas) => uprav(c => {
      c[k].cas = x
      navaz(c, k, n)
    })} /></>
  return <form onSubmit={e => e.preventDefault()}>
    <Sekce nadpis="Cesta">
      <Prepinac popis="Druh cesty" hodnota={zahr ? 'z' : 't'} zmena={v => uprav(c => { c.zahranicni = v === 'z'; navaz(c, 'start', n); navaz(c, 'zpet', n) })} moznosti={[['t', 'Tuzemská'], ['z', 'Zahraniční']]} />
      <div class="mrizka">
        <Text popis="Číslo cestovního příkazu" hodnota={c.cislo} zmena={v => uprav(c => { c.cislo = v })} />
        <Text popis="Jméno zaměstnance" hodnota={c.jmeno} zmena={v => uprav(c => { c.jmeno = v })} />
        <Text popis="Účel cesty" doplneno={c.ucel === VYCHOZI_UCEL} hodnota={c.ucel} zmena={v => uprav(c => { c.ucel = v })} />
        {zahr && <Stat popis="Cílový stát" pole="cilStat" staty={staty} prazdny="vyberte stát" hodnota={c.cilStat} zmena={v => uprav(c => { c.cilStat = v })} />}
      </div>
    </Sekce>
    <Sekce nadpis="Cesta tam" popis={[...pasma.values()].some(x => x.mistni) ? 'Časy opište tak, jak jsou na letence nebo na hodinách v daném místě. Na český čas je přepočítáme.' : undefined}>
      <Prepinac popis="Doprava" hodnota={c.dopravaTam} moznosti={DOPRAVA} zmena={v => uprav(c => zmenDopravuTam(c, v as Doprava, n))} />
      <div class="mrizka">{bod('start', 'Odkud', zahr && c.dopravaTam === 'letadlo' ? 'Odjezd na letiště' : 'Odjezd')}</div>
      <Trasa {...p} smer="tam" />
      <div class="mrizka">{bod('cil', 'Kam', 'Příjezd do cíle')}</div>
    </Sekce>
    <Sekce nadpis="Cesta zpět">
      <Prepinac potvrzuje popis="Doprava" hodnota={c.dopravaZpet} moznosti={DOPRAVA} zmena={v => uprav(c => { c.dopravaZpet = v as Doprava; c.zpetRucne = true; navaz(c, 'zpet', n) })} />
      <div class="mrizka">{bod('zpet', 'Odkud', 'Odjezd zpět', c.cil.misto)}</div>
      <Trasa {...p} smer="zpet" />
      <div class="mrizka">{bod('konec', 'Kam', 'Návrat, konec cesty', c.start.misto)}</div>
    </Sekce>
    <Sekce nadpis="Přerušení cesty" popis="Dohodnuté volno zaměstnance. Od konce práce do jejího dalšího začátku se stravné nepočítá. Běžný víkend na cestě sem nepatří.">
      <div class="radky">{c.preruseni.map((x, i) => <div class="radek" key={x.id} id={`pole-preruseni-${x.id}`}>
        <CasPole p={p} popis="Konec práce" klic={`${x.id}-od`} hodnota={x.od} zmena={v => uprav(c => { c.preruseni[i].od = v })} />
        <CasPole p={p} popis="Začátek další práce" klic={`${x.id}-do`} hodnota={x.do} zmena={v => uprav(c => { c.preruseni[i].do = v })} />
        <Text popis="Důvod" hodnota={x.duvod} zmena={v => uprav(c => { c.preruseni[i].duvod = v })} />
        <Odebrat co="přerušení" akce={() => uprav(c => { c.preruseni.splice(i, 1) })} />
        <Hlasky pole={`preruseni-${x.id}`} />
      </div>)}
        <button type="button" onClick={() => uprav(c => { c.preruseni.push({ id: noveId(), od: bezCasu(), do: bezCasu(), duvod: '' }) })}>Přidat přerušení</button></div>
    </Sekce>
    <Sekce nadpis="Jídla zdarma" popis="Zaškrtněte jídla, na která zaměstnanec nepřispíval, stravné se o ně krátí. Patří sem i snídaně v ceně hotelu, který platí firma."><Dny {...p} /></Sekce>
    {zahr && <Sekce nadpis="Kapesné" popis="Nepovinné, jen se schválením předem. Počítá se ze zahraničního stravného za každý den, před krácením za jídla."><KapesneCesty {...p} /></Sekce>}
    <Sekce nadpis="Vlastní auto"><VlastniAuto {...p} /></Sekce>
    <Sekce nadpis="Další výdaje" popis="Jen to, co zaměstnanec zaplatil sám a má na to doklad. Ubytování se proplácí nejvýš do limitu za noc."><Vydaje {...p} /></Sekce>
    <Sekce nadpis="Záloha a kurz">
      <div class="mrizka" id="pole-zaloha">
        <Text popis="Vyplacená záloha" cislo hodnota={c.zaloha.castka} zmena={v => uprav(c => { c.zaloha.castka = v })} />
        <Mena popis="Měna zálohy" hodnota={c.zaloha.mena} zmena={v => uprav(c => { c.zaloha.mena = v })} />
        <Datum popis="Den převzetí nebo připsání na účet" hodnota={c.zaloha.datum} zmena={v => uprav(c => { c.zaloha.datum = v })} />
      </div>
      <Hlasky pole="zaloha" />
      <Kurzy {...p} />
    </Sekce>
  </form>
}
