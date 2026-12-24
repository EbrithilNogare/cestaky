import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { nacti, platneSazby, precti, sleduj, stahni, stahniSoubor, trvale, uloz, vsechnyListky, type Stav } from '../uloziste/uloziste'
import { spocitej, type Vysledek as V } from '../vypocet/cesta'
import { kopieCesty, novaCesta } from '../vypocet/nova'
import { platiDo, slouci } from '../vypocet/vyhlaska'
import { dalsiDen, seznamStatu } from '../vypocet/sazby'
import { STAVY, type Cesta, type StavCesty } from '../vypocet/typy'
import { dopocitej } from '../vypocet/dopocet'
import { navaz } from '../vypocet/navaznost'
import { pasmaCesty, srovnejPasma } from '../vypocet/pasma'
import { odpovida, prehledXlsx } from '../uloziste/prehled'
import { Formular } from './Formular'
import { Nastaveni, chybyFirmy } from './Nastaveni'
import { prazdneHlaseni } from '../uloziste/hlaseni'
import { jeOdkaz, prectiOdkaz, zkratka } from '../uloziste/odkaz'
import { NahlasitChybu } from './Hlaseni'
import { Odkaz, Porovnani } from './Odkaz'
import { Rezim } from './Rezim'
import { PrehledKapesneho } from './PrehledKapesneho'
import { Tisk, Vysledek, vyplataText } from './Vysledek'
import { Sekce, Text, VRadku, Vyber, Zpravy, datum } from './prvky'

type Kde = { co: 'seznam' } | { co: 'nastaveni' } | { co: 'kapesne' } | { co: 'hlaseni' } | { co: 'cesta'; id: string }
const start = nacti()
/** Obnova zálohy nesmí smazat sazby nahrané později. */
function sazbyZeZalohy(a: Stav, s: Stav) {
  if (!a.sazby || !s.sazby) return a.sazby ?? s.sazby
  try { return slouci(a.sazby, s.sazby) } catch { return a.sazby }
}

/** Spodní lišta na mobilu. U samotného výsledku by jen překážela. */
function Lista({ v }: { v: V }) {
  const [videt, setVidet] = useState(false), zbyva = v.zpravy.filter(z => z.chyba).length
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setVidet(e.isIntersecting), { rootMargin: '0px 0px -25% 0px' })
    o.observe(document.getElementById('vysledek')!)
    return () => o.disconnect()
  }, [])
  return <button type="button" class={videt ? 'lista skryta' : 'lista'} tabIndex={videt ? -1 : undefined} onClick={() => document.getElementById('vysledek')?.scrollIntoView()}>{zbyva ? <span>Zbývá doplnit nebo opravit: {zbyva}</span> : <><span>Výsledek</span><strong>{vyplataText(v)}</strong></>}</button>
}

export function App() {
  const [stav, setStav] = useState(start.stav)
  const [kde, setKde] = useState<Kde>({ co: 'seznam' })
  const [hlaseni, setHlaseni] = useState(prazdneHlaseni)
  const [hledat, setHledat] = useState(''), [filtr, setFiltr] = useState<StavCesty | ''>('')
  const [ulozeno, setUlozeno] = useState(true)
  const [zprava, setZprava] = useState(start.poskozeno ? 'Uložená data se nepodařilo přečíst. Odložili jsme je stranou, obnovte prosím poslední zálohu v Nastavení.' : '')
  const zvenku = useRef(true)
  useEffect(() => { if (zvenku.current) { zvenku.current = false; return } setUlozeno(uloz(stav)) }, [stav])
  useEffect(() => sleduj(s => { zvenku.current = true; setStav(s) }), [])
  useEffect(() => { scrollTo(0, 0) }, [kde])
  // Žádá se až s první cestou, Firefox se totiž uživatele ptá.
  const [chraneno, setChraneno] = useState<boolean | null>()
  const jsouCesty = stav.cesty.length > 0
  useEffect(() => { if (jsouCesty) trvale().then(setChraneno) }, [jsouCesty])
  const uprav = (f: (s: Stav) => void) => setStav(s => { const n = structuredClone(s); f(n); return n })

  const sazby = platneSazby(stav), listky = useMemo(() => vsechnyListky(stav), [stav.listky])
  const staty = useMemo(() => seznamStatu(sazby), [sazby])
  const nazev = (id: string) => id === 'cz' ? 'Česko' : staty.find(s => s.id === id)?.nazev ?? id
  const vysledky = useMemo(() => kde.co === 'seznam' ? new Map(stav.cesty.map(c => [c.id, spocitej(c, stav.nastaveni, sazby, listky)])) : new Map(), [stav, kde])
  const c = kde.co === 'cesta' ? stav.cesty.find(x => x.id === kde.id) : undefined
  const v = c && spocitej(c, stav.nastaveni, sazby, listky)

  const zalohuj = () => { const s = { ...stav, zaloha: new Date().toISOString() }; stahni(`cestaky-zaloha-${s.zaloha.slice(0, 10)}.json`, s); setStav(s) }
  const obnov = async (f?: File) => {
    if (!f) return
    const s = precti(await f.text())
    if (!s) { setZprava('Soubor není záloha této aplikace. Nic se nezměnilo.'); scrollTo(0, 0); return }
    const zruseno = stav.cesty.length > 0 && !confirm(`Záloha obsahuje cesty: ${s.cesty.length}. Přidají se k současným a cesty se stejným označením se nahradí verzí ze zálohy.\n\nPokračovat?`)
    if (zruseno) return
    setStav(a => ({ ...s, cesty: [...s.cesty, ...a.cesty.filter(x => !s.cesty.some(y => y.id === x.id))], listky: { ...a.listky, ...s.listky }, sazby: sazbyZeZalohy(a, s) }))
    setZprava(`Obnoveno, cest v záloze: ${s.cesty.length}.`)
    scrollTo(0, 0)
  }
  const konec = platiDo(sazby), dochazi = new Date().toISOString().slice(0, 10) >= dalsiDen(konec, -31)
  const nastavStav = (id: string, v: string) => uprav(s => { const x = s.cesty.find(y => y.id === id); if (x) { x.stav = v as StavCesty; x.upraveno = new Date().toISOString() } })
  const nalezene = stav.cesty.filter(x => odpovida(x, nazev(x.cilStat), hledat)), zobrazene = nalezene.filter(x => !filtr || x.stav === filtr)
  const exportuj = () => stahniSoubor(`cestaky-prehled-${new Date().toISOString().slice(0, 10)}.xlsx`, prehledXlsx(zobrazene.map(x => ({ c: x, v: spocitej(x, stav.nastaveni, sazby, listky), stat: nazev(x.cilStat) }))), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  const pridej = (x: Cesta) => { uprav(s => { s.cesty.unshift(x) }); setKde({ co: 'cesta', id: x.id }) }
  const aktualni = useRef(stav)
  aktualni.current = stav
  useEffect(() => {
    const otevri = async () => {
      const hash = location.hash
      if (!jeOdkaz(hash)) return
      // Adresa se vyčistí, aby obnovení stránky nepřepsalo pozdější úpravy.
      history.replaceState(null, '', location.pathname + location.search)
      const x = await prectiOdkaz(hash)
      if (!x) { setZprava('Odkaz na cestu je neúplný nebo poškozený. Požádejte o nový a zkopírujte ho celý.'); return }
      const mam = aktualni.current.cesty.find(y => y.id === x.id), stejna = mam && zkratka(mam) === zkratka(x)
      const nahradit = mam && !stejna && confirm(`Cestu ${x.cil.misto || 'bez cíle'} už tu máte, ale v odkazu je jiná verze.\n\nNahradit vaši verzi verzí z odkazu? Nejde to vrátit.`)
      if (!mam) uprav(s => { s.cesty.unshift(x) })
      else if (nahradit) uprav(s => { s.cesty = s.cesty.map(y => y.id === x.id ? x : y) })
      setKde({ co: 'cesta', id: x.id })
      setZprava(!mam || nahradit ? 'Cesta z odkazu je otevřená a uložená v tomto prohlížeči. Počítá se podle vašeho nastavení.' : stejna ? '' : 'Zůstala vaše verze cesty, odkaz nic nezměnil.')
    }
    otevri()
    addEventListener('hashchange', otevri)
    return () => removeEventListener('hashchange', otevri)
  }, [])
  const firemniChyby = chybyFirmy(stav).length > 0

  return <>
    <header class="hlavicka"><button type="button" class="znacka" onClick={() => setKde({ co: 'seznam' })}>Cesťáky</button>
      <nav><button type="button" aria-current={kde.co === 'seznam' ? 'page' : undefined} onClick={() => setKde({ co: 'seznam' })}>Moje cesty</button>
        <button type="button" aria-current={kde.co === 'kapesne' ? 'page' : undefined} onClick={() => setKde({ co: 'kapesne' })}>Kapesné</button>
        <button type="button" aria-current={kde.co === 'nastaveni' ? 'page' : undefined} onClick={() => setKde({ co: 'nastaveni' })}>Nastavení</button>
        <button type="button" aria-current={kde.co === 'hlaseni' ? 'page' : undefined} onClick={() => setKde({ co: 'hlaseni' })}>Nahlásit chybu</button><Rezim /></nav></header>
    {!ulozeno && <p class="pruh chyba" role="alert">Prohlížeč data neuložil. Stáhněte si zálohu, jinak o změny po zavření přijdete. <button type="button" onClick={zalohuj}>Stáhnout zálohu</button></p>}
    {zprava && <p class="pruh" role="status">{zprava} <button type="button" onClick={() => setZprava('')}>Zavřít</button></p>}
    {dochazi && kde.co !== 'cesta' && <p class="pruh">Sazby v aplikaci platí do {datum(konec)}. Jakmile vyjde nová vyhláška, přidejte ji. {kde.co !== 'nastaveni' && <button type="button" onClick={() => setKde({ co: 'nastaveni' })}>Přidat vyhlášku</button>}</p>}
    {firemniChyby && kde.co !== 'nastaveni' && <p class="pruh chyba" role="alert">Firemní sazby v nastavení obsahují chybu, výsledky nemusí být správné. <button type="button" onClick={() => setKde({ co: 'nastaveni' })}>Opravit</button></p>}
    <main>
      {kde.co === 'kapesne' && <PrehledKapesneho sazby={sazby} />}
      {kde.co === 'hlaseni' && <NahlasitChybu h={hlaseni} zmena={setHlaseni} />}
      {kde.co === 'nastaveni' && <Nastaveni stav={stav} uprav={uprav}>
        <Sekce nadpis="Záloha" popis="Hodí se při přechodu na jiný počítač nebo prohlížeč. Obsahuje všechny cesty, nastavení i přidané vyhlášky.">
          <p class="uvod">Data jsou jen v tomto prohlížeči. {chraneno && 'Prohlížeč je sám nesmaže, ale vymazáním'}{chraneno === false && 'Prohlížeč trvalé uložení zatím nepovolil, při nedostatku místa je může smazat. Také vymazáním'}{chraneno == null && 'Vymazáním'} dat prohlížeče o ně můžete přijít.{stav.zaloha && ` Poslední záloha: ${datum(stav.zaloha.slice(0, 10))}.`}</p>
          <div class="tlacitka"><button type="button" onClick={zalohuj}>Stáhnout zálohu</button>
            <label class="tlacitko">Obnovit ze zálohy<input type="file" accept=".json,application/json" onChange={e => { obnov(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label></div>
        </Sekce>
      </Nastaveni>}
      {kde.co === 'seznam' && <div class="seznam">
        <div class="nadpis"><h1>Moje cesty</h1><button type="button" class="primarni" onClick={() => pridej(novaCesta(stav.nastaveni))}>Nová cesta</button></div>
        {stav.cesty.length === 0 ? <div class="prazdno sekce"><h2>Zatím tu nic není</h2><p>Založte první cestu. Hotové vyúčtování pak vytisknete, nebo ho pošlete účetní jako odkaz.</p></div> : <>
          <div class="hledani"><Text popis="Hledat" placeholder="jméno, číslo příkazu, cíl" hodnota={hledat} zmena={setHledat} />
            <Vyber popis="Stav" hodnota={filtr || 'vse'} zmena={v => setFiltr(v === 'vse' ? '' : v as StavCesty)} moznosti={[['vse', `Všechny (${nalezene.length})`], ...Object.entries(STAVY).map(([k, t]) => [k, `${t} (${nalezene.filter(x => x.stav === k).length})`] as [string, string])]} />
            <VRadku><button type="button" disabled={!zobrazene.length} onClick={exportuj}>Export do Excelu ({zobrazene.length})</button></VRadku></div>
          {!zobrazene.length ? <p class="prazdno">Nic neodpovídá hledání nebo zvolenému stavu.</p> : <ul>{zobrazene.map(x => {
            const r = vysledky.get(x.id), hotovo = r && !r.zpravy.some((z: any) => z.chyba)
            return <li key={x.id}><button type="button" class="otevrit" onClick={() => setKde({ co: 'cesta', id: x.id })}>
              <strong>{x.cil.misto || (x.cilStat && nazev(x.cilStat)) || 'Bez cíle'}</strong><span>{[x.cislo && `č. ${x.cislo}`, x.start.cas.d && datum(x.start.cas.d) + (x.konec.cas.d && x.konec.cas.d !== x.start.cas.d ? ` až ${datum(x.konec.cas.d)}` : ''), x.jmeno, x.ucel].filter(Boolean).join(' · ')}</span></button>
              <b>{hotovo ? vyplataText(r) : 'rozepsáno'}</b>
              <select class={`stav ${x.stav}`} aria-label={`Stav cesty ${x.cil.misto || 'bez cíle'}`} value={x.stav} onChange={e => nastavStav(x.id, e.currentTarget.value)}>{Object.entries(STAVY).map(([k, t]) => <option value={k} selected={k === x.stav}>{t}</option>)}</select>
              <button type="button" onClick={() => pridej(kopieCesty(x))}>Kopie</button>
              <button type="button" class="odebrat" onClick={() => { if (confirm(`Smazat cestu ${x.cil.misto || 'bez cíle'}? Nejde to vrátit.`)) uprav(s => { s.cesty = s.cesty.filter(y => y.id !== x.id) }) }}>Smazat</button></li>
          })}</ul>}</>}
      </div>}
      {c && v && <Zpravy.Provider value={v.zpravy}><div class="pracovni">
        <div><h1>{c.cil.misto ? `Cesta: ${c.cil.misto}` : 'Nová cesta'}</h1>{c.cislo && <p class="uvod">Cestovní příkaz č. {c.cislo}</p>}
          <Formular key={c.id} c={c} v={v} n={stav.nastaveni} staty={staty} listky={listky} sazby={sazby} vlozListky={l => uprav(s => { Object.assign(s.listky, l) })}
            uprav={f => uprav(s => { const x = s.cesty.find(y => y.id === c.id); if (x) { const pred = pasmaCesty(x, true); f(x); for (const k of srovnejPasma(pred, x)) navaz(x, k, s.nastaveni); dopocitej(x, s.nastaveni); x.upraveno = new Date().toISOString() } })} /></div>
        <aside id="vysledek"><Porovnani c={c} v={v} /><Vysledek v={v} nazev={nazev}>
          <Vyber popis="Stav cesty" hodnota={c.stav} zmena={x => nastavStav(c.id, x)} moznosti={Object.entries(STAVY)} />
          <button type="button" class="primarni" disabled={v.zpravy.some(z => z.chyba)} onClick={() => print()}>Vytisknout nebo uložit PDF</button>
          <Odkaz c={c} v={v} /></Vysledek></aside>
        <Lista v={v} />
      </div><Tisk c={c} v={v} n={stav.nastaveni} nazev={nazev} /></Zpravy.Provider>}
      {kde.co === 'cesta' && !c && <p class="prazdno">Tahle cesta už neexistuje.</p>}
    </main>
  </>
}
