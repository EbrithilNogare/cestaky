import { useState } from 'preact/hooks'
import { zkontrolujSazby, type Sazby, type StatSazba } from '../vypocet/sazby'
import { ctiHlavicku, ctiTuzemskou, ctiZahranicni, posledniTuzemska, pridejObdobi, pridejTuzemskou, rozdily, POLE_TUZ, type Tuzemska } from '../vypocet/vyhlaska'
import { naCislo } from '../vypocet/zlomek'
import { Datum, Prepinac, Text, Vyber, datum } from './prvky'

const NAZVY: Record<keyof Tuzemska, string> = {
  min1: 'Stravné 5–12 h (Kč)', min2: 'Stravné 12–18 h (Kč)', min3: 'Stravné nad 18 h (Kč)', max1: 'Horní hranice 5–12 h (Kč)', max2: 'Horní hranice 12–18 h (Kč)', max3: 'Horní hranice nad 18 h (Kč)',
  osobni: 'Osobní auto za km (Kč)', jednostopa: 'Motocykl za km (Kč)', ba95: 'Benzin 95 (Kč/l)', ba98: 'Benzin 98 (Kč/l)', nafta: 'Nafta (Kč/l)', elektrina: 'Elektřina (Kč/kWh)',
}
const stejne = (a: string, b: string) => { const x = naCislo(a), y = naCislo(b); return !!x && !!y && x.porovnej(y) === 0 }

export function NovaVyhlaska({ sazby, uloz }: { sazby: Sazby; uloz: (s: Sazby, zprava: string) => void }) {
  const minule = sazby.zahranicni_stravne.at(-1)!.sazby
  const [typ, setTyp] = useState('zahr')
  const [od, setOd] = useState(''), [predpis, setPredpis] = useState('')
  const [tuz, setTuz] = useState<Tuzemska>(() => posledniTuzemska(sazby))
  const [zahr, setZahr] = useState<StatSazba[]>(minule)
  const [zprava, setZprava] = useState(''), [chyba, setChyba] = useState('')
  const [stat, setStat] = useState(''), [castka, setCastka] = useState(''), [mena, setMena] = useState('')
  const stare = posledniTuzemska(sazby), r = rozdily(minule, zahr)
  const znovu = (t: string) => { setTyp(t); setOd(''); setPredpis(''); setTuz(stare); setZahr(minule); setZprava(''); setChyba('') }

  const vloz = (t: string) => {
    setChyba(''); setZprava('')
    const h = ctiHlavicku(t)
    if (typ === 'zahr') {
      const z = ctiZahranicni(t, minule)
      if (!z) { setChyba('V textu jsem nenašel úplnou tabulku států. Označte na stránce vyhlášky všechno (Ctrl+A, na Macu Cmd+A), zkopírujte a vložte znovu. Pokud vyhláška mění jen některé státy, upravte je níže.'); return }
      setZahr(z.sazby)
      setZprava(`Přečteno: ${z.sazby.length} sazeb.${z.uzemiPrevzata ? ' Poznámky o závislých územích v textu nebyly, převzaly se z minulé vyhlášky.' : ''} Zkontrolujte změny níže.`)
    } else {
      const n = ctiTuzemskou(t), k = Object.keys(n).length
      if (!k) { setChyba('V textu jsem nenašel žádnou sazbu. Vyhlášky, které mění jen jedno číslo, opište ručně do polí níže.'); return }
      setTuz({ ...stare, ...n })
      const chybi = POLE_TUZ.filter(p => !n[p])
      setZprava(`Přečteno hodnot: ${k} z ${POLE_TUZ.length}.${chybi.length ? ` Nenašlo se: ${chybi.map(p => NAZVY[p]).join(', ')}. Zůstaly tam současné hodnoty, zkontrolujte je.` : ''}`)
    }
    setOd(h.od); setPredpis(h.predpis)
  }
  const potvrd = () => {
    setChyba('')
    if (!/^\d{4}-\d\d-\d\d$/.test(od) || !predpis.trim()) { setChyba('Doplňte číslo vyhlášky a den, od kterého platí.'); return }
    try {
      if (typ === 'zahr' && !r.zmeny.length && !r.pribyly.length && !r.zmizely.length && od <= sazby.zahranicni_stravne.at(-1)!.do) throw new Error('Sazby jsou stejné jako poslední uložené, není co přidat.')
      const s = typ === 'zahr' ? pridejObdobi(sazby, 'zahranicni_stravne', { od, predpis: predpis.trim(), sazby: zahr }) : pridejTuzemskou(sazby, od, predpis.trim(), tuz)
      const e = zkontrolujSazby(s)
      if (e) throw new Error(e)
      uloz(s, `Sazby podle vyhlášky ${predpis.trim()} platí od ${datum(od)}. Starší sazby zůstaly uložené.`)
    } catch (e) { setChyba((e as Error).message.replace(/\d{4}-\d\d-\d\d/g, datum)) }
  }
  const zmenStat = () => {
    if (!stat || !/^[1-9]\d{0,3}$/.test(castka.trim()) || !/^[A-Z]{3}$/.test(mena)) { setChyba('Vyberte stát a zadejte sazbu celým číslem a měnu, například 50 EUR.'); return }
    setChyba(''); setZahr(zahr.map(s => s.id === stat ? { ...s, sazba: Number(castka), mena } : s)); setStat(''); setCastka(''); setMena('')
  }
  return <div class="vyhlaska">
    <Prepinac popis="Co vyhláška mění" hodnota={typ} zmena={znovu} moznosti={[['zahr', 'Zahraniční stravné a kapesné'], ['tuz', 'Tuzemské stravné, kilometry a paliva']]} />
    <p>{typ === 'zahr'
      ? <>Vyhlášku vydává Ministerstvo financí. Najdete ji na <a target="_blank" rel="noreferrer" href="https://mf.gov.cz/cs/dane-a-ucetnictvi/cestovni-nahrady">webu ministerstva</a> nebo na <a target="_blank" rel="noreferrer" href="https://www.zakonyprolidi.cz/">Zákonech pro lidi</a>. Kapesné se počítá z těchto sazeb, takže se změní samo.</>
      : <>Vyhlášku vydává Ministerstvo práce a sociálních věcí. Najdete ji v <a target="_blank" rel="noreferrer" href="https://ppropo.mpsv.cz/">příručce ministerstva</a> nebo na <a target="_blank" rel="noreferrer" href="https://www.zakonyprolidi.cz/">Zákonech pro lidi</a>.</>}</p>
    <div class="pole"><label for="text-vyhlasky">Vložte celý zkopírovaný text vyhlášky</label>
      <textarea id="text-vyhlasky" rows={3} value="" onInput={e => { const t = e.currentTarget.value; e.currentTarget.value = ''; if (t.trim()) vloz(t) }} /></div>
    {zprava && <p class="hlaska" role="status">{zprava}</p>}
    <div class="mrizka"><Text popis="Číslo vyhlášky" placeholder="283/2026 Sb." hodnota={predpis} zmena={setPredpis} /><Datum popis="Platí od" hodnota={od} zmena={setOd} /></div>
    {typ === 'tuz' ? <div class="mrizka">{POLE_TUZ.map(k => <Text key={k} popis={NAZVY[k]} cislo hodnota={tuz[k]} zmena={v => setTuz({ ...tuz, [k]: v })} napoveda={stejne(tuz[k], stare[k]) ? 'beze změny' : `dosud ${stare[k]}`} />)}</div> : <>
      <div class="mrizka">
        <Vyber popis="Opravit nebo změnit jeden stát" hodnota={stat} zmena={v => { setStat(v); const s = zahr.find(x => x.id === v); setCastka(s ? String(s.sazba) : ''); setMena(s?.mena ?? '') }} moznosti={[['', 'vyberte stát'], ...zahr.map(s => [s.id, s.nazev] as [string, string])]} />
        <Text popis="Sazba" cislo hodnota={castka} zmena={setCastka} /><Text popis="Měna" hodnota={mena} zmena={v => setMena(v.toUpperCase())} />
        <button type="button" class="dole" onClick={zmenStat}>Použít</button>
      </div>
      <div><h3>Změny proti současným sazbám: {r.zmeny.length}</h3>
        {r.zmeny.length > 0 && <ul class="zmeny">{r.zmeny.map(z => <li>{z.nazev}: {z.stara} → <strong>{z.nova}</strong></li>)}</ul>}
        {r.pribyly.length > 0 && <p>Nově uvedené: {r.pribyly.join(', ')}</p>}
        {r.zmizely.length > 0 && <p>Už neuvedené samostatně: {r.zmizely.join(', ')}</p>}</div></>}
    {chyba && <p class="hlaska chyba" role="alert">{chyba}</p>}
    <div class="tlacitka"><button type="button" class="primarni" onClick={potvrd}>Přidat nové sazby</button></div>
  </div>
}
