import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { novaFirma, platneSazby, stahni, type Stav } from '../uloziste/uloziste'
import { odeberPosledni, platiDo, posledniPridane, slouci } from '../vypocet/vyhlaska'
import { NovaVyhlaska } from './NovaVyhlaska'
import { DRUHY, zkontrolujSazby } from '../vypocet/sazby'
import type { Auto, Nastaveni as N, Palivo } from '../vypocet/typy'
import { naCislo } from '../vypocet/zlomek'
import { PALIVA, VOZIDLA } from './Formular'
import { Datum, Odebrat, Prepinac, Sekce, Text, Vyber, Zaskrtni, datum } from './prvky'
import { Predpisy } from './Predpisy'

const PASMA = ['5–12 h', '12–18 h', 'nad 18 h']
/** Firemní pravidla nesmí jít pod zákon. */
export function chybyFirmy(s: Stav): string[] {
  const r: string[] = [], n = s.nastaveni, verejna = n.sfera === 'verejna'
  n.firma.forEach((f, i) => {
    const kde = `Období ${i + 1}: `
    if (!f.od || !f.do || f.od > f.do) { r.push(kde + 'doplňte platnost od–do.'); return }
    if (n.firma.some((g, j) => j < i && g.od <= f.do && f.od <= g.do)) r.push(kde + 'překrývá se s jiným obdobím.')
    const cislo = (v: string, a: number, b: number) => { const x = naCislo(v); return !v || (!!x && +x.text(6) >= a && +x.text(6) <= b) }
    for (const o of platneSazby(s).tuzemske_stravne_kc.filter(o => o.od <= f.do && f.od <= o.do)) f.stravne.forEach((v, p) => {
      const k = (['5az12', 'nad12az18', 'nad18'] as const)[p], max = verejna ? o.maximum_verejna_sfera[k] : 1e6
      if (!cislo(v, o.minimum[k], max)) r.push(`${kde}stravné ${PASMA[p]} musí být nejméně ${o.minimum[k]} Kč${verejna ? ` a nejvýše ${max} Kč` : ''} (${o.predpis}).`)
    })
    f.kraceni.forEach((v, p) => { if (!cislo(v, 0, [70, 35, 25][p])) r.push(`${kde}krácení ${PASMA[p]} může být nejvýše ${[70, 35, 25][p]} %.`) })
    if (!cislo(f.procentoZahr, 75, 100)) r.push(kde + 'zahraniční sazba musí být 75 až 100 %.')
    for (const o of platneSazby(s).nahrada_km_kc.filter(o => o.od <= f.do && f.od <= o.do)) if (!cislo(f.km, +o.osobni, 1000)) r.push(`${kde}náhrada za km musí být nejméně ${o.osobni.replace('.', ',')} Kč.`)
  })
  return r
}

export function Nastaveni({ stav, uprav, children }: { children?: ComponentChildren; stav: Stav; uprav: (f: (s: Stav) => void) => void }) {
  const n = stav.nastaveni, sazby = platneSazby(stav), verejna = n.sfera === 'verejna'
  const z = (f: (n: N) => void) => uprav(s => f(s.nastaveni))
  const [zprava, setZprava] = useState('')
  const [rok, setRok] = useState(sazby.zahranicni_stravne.at(-1)!.od)
  const zahr = sazby.zahranicni_stravne.find(o => o.od === rok) ?? sazby.zahranicni_stravne.at(-1)!
  const chyby = chybyFirmy(stav), pridane = posledniPridane(sazby)
  const nahraj = async (f?: File) => {
    if (!f) return
    let x: any
    try { x = JSON.parse(await f.text()) } catch { setZprava('Soubor není platný JSON.'); return }
    const e = zkontrolujSazby(x)
    if (e) { setZprava(`Sazby se nenahrály. ${e}`); return }
    for (const k of ['tuzemske_stravne_kc', 'nahrada_km_kc', 'phm_kc', 'zahranicni_stravne']) x[k].sort((a: any, b: any) => a.od.localeCompare(b.od))
    try {
      const n = slouci(sazby, x)
      if (n === sazby) { setZprava('Soubor neobsahuje žádné novější období. Nic se nezměnilo.'); return }
      uprav(s => { s.sazby = n }); setZprava('Nová období jsou přidaná, starší sazby zůstaly.')
    } catch (e) { setZprava(`Sazby se nenahrály. ${(e as Error).message}`) }
  }
  return <div class="nastaveni">
    <h1>Nastavení</h1>
    <Sekce nadpis="Zaměstnavatel">
      <Prepinac popis="Typ" hodnota={n.sfera} zmena={v => z(n => { n.sfera = v as N['sfera'] })} moznosti={[['soukroma', 'Soukromá firma'], ['verejna', 'Státní nebo příspěvková organizace']]} />
      <Zaskrtni popis="Při průjezdu více státy počítat sazbou cílového státu" hodnota={n.tranzitCil} zmena={v => z(n => { n.tranzitCil = v })} napoveda="Vypnuto znamená podle zákona: sazba státu, kde člověk strávil ten den nejvíce času. Po zapnutí může vyjít méně, než na co má zaměstnanec nárok." />
      <Zaskrtni popis="Proplácet ubytování i po dobu přerušení cesty" hodnota={n.hotelPriPreruseni} zmena={v => z(n => { n.hotelPriPreruseni = v })} />
    </Sekce>
    <Sekce nadpis="Limity ubytování za noc" popis="Vyšší cena se proplatí jen do limitu. Eura se převádějí kurzem ČNB na měnu dokladu."><div class="mrizka">
      <Text popis="Česko (Kč)" cislo hodnota={n.limity.cz} zmena={v => z(n => { n.limity.cz = v })} />
      <Text popis="Evropa (EUR)" cislo hodnota={n.limity.evropa} zmena={v => z(n => { n.limity.evropa = v })} />
      <Text popis="Zbytek světa (EUR)" cislo hodnota={n.limity.svet} zmena={v => z(n => { n.limity.svet = v })} />
    </div></Sekce>
    <Sekce nadpis="Předvyplnění"><div class="mrizka">
      <Text popis="Jméno zaměstnance" hodnota={n.jmeno} zmena={v => z(n => { n.jmeno = v })} />
      <Text popis="Odhad cesty na českou hranici (hodin)" cislo hodnota={n.odhadHodin} zmena={v => z(n => { n.odhadHodin = v })} />
      <Vyber popis="Vozidlo" moznosti={VOZIDLA} hodnota={n.auto.vozidlo} zmena={v => z(n => { n.auto.vozidlo = v as Auto['vozidlo'] })} />
      <Vyber popis="Palivo" moznosti={PALIVA} hodnota={n.auto.palivo} zmena={v => z(n => { n.auto.palivo = v as Palivo })} />
      <Text popis="Spotřeba na 100 km" cislo hodnota={n.auto.spotreba} zmena={v => z(n => { n.auto.spotreba = v })} />
    </div></Sekce>
    <Sekce nadpis="Firemní sazby" popis="Jen pokud je stanoví vnitřní předpis. Prázdné pole znamená sazbu ze zákona.">
      <div class="radky">{n.firma.map((f, i) => {
        const y = (g: (f: N['firma'][number]) => void) => z(n => g(n.firma[i]))
        return <div class="radek" key={f.id}>
          <Datum popis="Platí od" hodnota={f.od} zmena={v => y(f => { f.od = v })} /><Datum popis="Platí do" hodnota={f.do} zmena={v => y(f => { f.do = v })} />
          {PASMA.map((p, k) => <Text popis={`Stravné ${p} (Kč)`} cislo hodnota={f.stravne[k]} zmena={v => y(f => { f.stravne[k] = v })} />)}
          {!verejna && PASMA.map((p, k) => <Text popis={`Krácení ${p} (%)`} cislo placeholder={['70', '35', '25'][k]} hodnota={f.kraceni[k]} zmena={v => y(f => { f.kraceni[k] = v })} />)}
          {!verejna && <Text popis="Zahraniční sazba (%)" cislo placeholder="100" hodnota={f.procentoZahr} zmena={v => y(f => { f.procentoZahr = v })} />}
          {!verejna && <Text popis="Náhrada za km (Kč)" cislo hodnota={f.km} zmena={v => y(f => { f.km = v })} />}
          <Odebrat co="období" akce={() => z(n => { n.firma.splice(i, 1) })} />
        </div>
      })}
        {chyby.map(c => <p class={c.includes('doplňte platnost') ? 'hlaska' : 'hlaska chyba'} role="alert"><Predpisy text={c} /></p>)}
        <button type="button" onClick={() => z(n => { n.firma.push(novaFirma()) })}>Přidat období</button></div>
    </Sekce>
    <Sekce nadpis="Nová vyhláška" popis={`Sazby v aplikaci platí do ${datum(platiDo(sazby))}. Nové se přidají jako další období. Staré zůstanou, takže starší cestovní příkazy se dál počítají původními sazbami.`}>
      <NovaVyhlaska key={DRUHY.map(d => sazby[d].length).join('-')} sazby={sazby} uloz={(x, t) => { uprav(s => { s.sazby = x }); setZprava(t) }} />
      {zprava && <p class="hlaska" role="status"><Predpisy text={zprava} /></p>}
      {pridane && <div class="tlacitka"><button type="button" onClick={() => { if (confirm(`Odebrat sazby podle vyhlášky ${pridane.predpis} platné od ${datum(pridane.od)}?`)) { uprav(s => { s.sazby = odeberPosledni(sazby) }); setZprava('Naposledy přidané sazby jsou odebrané.') } }}>Odebrat naposledy přidané sazby ({pridane.predpis})</button></div>}
    </Sekce>
    <Sekce nadpis="Všechny uložené sazby">
      <div class="tabulka"><table><thead><tr><th>Tuzemské stravné (Kč)</th>{PASMA.map(p => <th class="p">{p}</th>)}</tr></thead><tbody>{sazby.tuzemske_stravne_kc.map(o => <tr><th scope="row">{datum(o.od)} až {datum(o.do)}<small><Predpisy text={o.predpis} /></small></th><td class="p">{o.minimum['5az12']}</td><td class="p">{o.minimum.nad12az18}</td><td class="p">{o.minimum.nad18}</td></tr>)}</tbody></table></div>
      <div class="tabulka"><table><thead><tr><th>Paliva (Kč)</th><th class="p">Benzin 95</th><th class="p">Benzin 98</th><th class="p">Nafta</th><th class="p">1 kWh</th></tr></thead><tbody>{sazby.phm_kc.map(o => <tr><th scope="row">{datum(o.od)} až {datum(o.do)}<small><Predpisy text={o.predpis} /></small></th>{[o.ba95, o.ba98, o.nafta, o.elektrina_kwh].map(x => <td class="p">{x.replace('.', ',')}</td>)}</tr>)}</tbody></table></div>
      <div class="tabulka"><table><thead><tr><th>Náhrada za km (Kč)</th><th class="p">Auto</th><th class="p">Motocykl</th></tr></thead><tbody>{sazby.nahrada_km_kc.map(o => <tr><th scope="row">{datum(o.od)} až {datum(o.do)}<small><Predpisy text={o.predpis} /></small></th><td class="p">{o.osobni.replace('.', ',')}</td><td class="p">{o.jednostopa_a_trikolky.replace('.', ',')}</td></tr>)}</tbody></table></div>
      <details><summary>Zahraniční stravné podle států</summary>
        <Vyber popis="Období" hodnota={zahr.od} zmena={setRok} moznosti={sazby.zahranicni_stravne.map(o => [o.od, `${datum(o.od)} až ${datum(o.do)} (${o.predpis})`])} />
        <p class="napoveda">Zdroj sazeb: <Predpisy text={zahr.predpis} /></p>
        <table><tbody>{zahr.sazby.map(s => <tr key={s.id}><th scope="row">{s.nazev}{s.zahrnuje && <small>{s.zahrnuje.join(', ')}</small>}</th><td class="p">{s.sazba} {s.mena}</td></tr>)}</tbody></table>
      </details>
      <div class="tlacitka">
        <label class="tlacitko">Nahrát soubor sazeb<input type="file" accept=".json,application/json" onChange={e => { nahraj(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
        <button type="button" onClick={() => stahni('sazby.json', sazby)}>Stáhnout současné sazby</button>
      </div>
    </Sekce>
    <Sekce nadpis="Jak aplikace řeší nejasná místa" popis="Zákon tu nedává jednoznačnou odpověď. Před ostrým použitím je potvrďte s účetní."><ul>
      <li>Dvoudenní tuzemská cesta: porovnávají se částky po krácení za jídla a použije se vyšší.</li>
      <li>Dva dny přes Nový rok počítané dohromady: platí sazba dne odjezdu.</li>
      <li>Den v ČR i v zahraničí: jídlo krátí jen stravné té části dne, kde bylo poskytnuto.</li>
      <li>Let se počítá státu, kde letadlo přistane. Poslední let do ČR státu, odkud odletělo.</li>
      <li>Místní časy v zahraničí se převádějí na český čas a dny se dělí podle české půlnoci.</li>
      <li>Stejně dlouhý pobyt ve dvou státech: předvyplní se cílový stát, volbu lze změnit u jídel.</li>
      <li>Snídaně v ceně hotelu, který platí zaměstnavatel, je bezplatné jídlo.</li>
    </ul></Sekce>
    {children}
  </div>
}

