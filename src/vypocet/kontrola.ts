import { CZ, type Cas, type Cesta, type Nastaveni } from './typy'
import { naCislo } from './zlomek'
import { cenyDokladu } from './auto'
import { casHranice, dny, minuty } from './useky'
import { platneKapesne } from './stravne'
import { oblast } from './ubytovani'
import { predvyplnene } from './navaznost'
import { denKurzu } from './meny'
import { znamaMena } from './hledani'
import { dalsiDen } from './sazby'
import { podezreleRychle } from './doba'

const SOUSEDE = ['slovensko', 'nemecko', 'rakousko', 'polsko']
export type Zprava = { pole: string; text: string; chyba: boolean; /** Překročený limit, zobrazí se červeně. */ limit?: boolean; /** Přímo u pole už to stojí jinak, tam se neopakuje. */ uPole?: boolean }

/** Obvyklá doba jídel v minutách od půlnoci. Jen pro varování, na výpočet nemá vliv. */
const DOBA_JIDEL = [['s', 'snídaně', 300, 600], ['o', 'oběda', 660, 900], ['v', 'večeře', 1020, 1320]] as const
/** Zaškrtnutá jídla, která cesta podle odjezdu nebo návratu nejspíš nezahrnuje. */
function jidlaMimoCestu(c: Cesta): string[] {
  const text = (x: Cas, kdy: string, mimo: (m: number, od: number, doKdy: number) => boolean) => {
    if (minuty(x) === null) return []
    const [h, min] = x.t.split(':').map(Number), j = c.jidla[x.d] ?? {}
    const jidla = DOBA_JIDEL.filter(([k, , od, doKdy]) => j[k] && mimo(h * 60 + min, od, doKdy)).map(y => y[1])
    if (!jidla.length) return []
    const v = [2, 3, 4, 12, 13, 14].includes(h) || h >= 20 ? 've' : 'v'
    return [`${kdy.replace('#', `${+x.d.slice(8)}. ${+x.d.slice(5, 7)}. ${v} ${h}:${x.t.slice(3)}`)} obvyklou dobou ${jidla.join(', ').replace(/, ([^,]*)$/, ' a $1')}. Zkontrolujte zaškrtnutá jídla zdarma.`]
  }
  return [
    ...text(c.start.cas, 'Odjezd # je až za', (m, _, doKdy) => m >= doKdy),
    ...text(c.konec.cas, 'Návrat # je ještě před', (m, od) => m <= od),
  ]
}

export function zkontroluj(c: Cesta, n: Nastaveni): Zprava[] {
  const z: Zprava[] = []
  const chyba = (pole: string, text: string) => z.push({ pole, text, chyba: true })
  const pozor = (pole: string, text: string, uPole?: boolean) => z.push({ pole, text, chyba: false, ...(uPole && { uPole }) })
  const cas = (pole: string, x: Cas, nazev: string) => {
    const m = minuty(x)
    if (m === null) chyba(pole, `Doplňte datum a čas: ${nazev}.`)
    return m
  }
  let posledni: { m: number; nazev: string } | null = null
  const poRade = (pole: string, x: Cas, nazev: string) => {
    const m = cas(pole, x, nazev)
    if (m === null) return
    if (posledni && m < posledni.m) chyba(pole, `${nazev[0].toUpperCase() + nazev.slice(1)} nemůže být dřív než ${posledni.nazev}.`)
    else posledni = { m, nazev }
  }
  poRade('start', c.start.cas, 'odjezd na cestu')
  if (c.zahranicni && !c.cilStat) chyba('cilStat', 'Vyberte cílový stát.')
  if (c.zahranicni && c.cilStat === 'cz') chyba('cilStat', 'Cílem zahraniční cesty nemůže být Česko. Změňte druh cesty na tuzemskou.')
  const smer = (s: 'tam' | 'zpet') => {
    if (!c.zahranicni) return
    const S = s === 'tam' ? 'Tam' : 'Zpet'
    if (c[`doprava${S}`] === 'letadlo') {
      const l = c[`lety${S}`]
      if (!l.length) chyba(`lety${S}`, 'Přidejte let.')
      l.forEach((x, i) => {
        poRade(`let-${x.id}`, x.odlet, 'odlet'); poRade(`let-${x.id}`, x.prilet, 'přílet')
        if (!x.stat && i < l.length - 1) chyba(`let-${x.id}`, 'Vyberte stát, kde letadlo přistane.')
      })
    } else {
      const h = c[`hranice${S}`]
      h.forEach((x, i) => {
        poRade(`hranice-${x.id}`, casHranice(c, s, i, n), 'přechod hranice')
        if (!x.stat && i < h.length - 1) chyba(`hranice-${x.id}`, 'Vyberte stát, do kterého vjíždíte.')
        if (x.odhad && casHranice(c, s, i, n).d) pozor(`hranice-${x.id}`, 'Čas na české hranici je jen odhad. Potvrďte ho, nebo opravte podle skutečnosti.', true)
      })
      // Na české hranici se vjíždí jen k sousedům. Jinak chybí průjezd, který rozhoduje o sazbě.
      const soused = s === 'tam' ? h[0]?.stat || (h.length === 1 ? c.cilStat : '') : h.at(-2)?.stat || (h.length === 1 ? c.cilStat : '')
      if (soused && !SOUSEDE.includes(soused)) pozor(`hranice-${(s === 'tam' ? h[0] : h.at(-1)!).id}`, `Cesta ${s === 'tam' ? 'tam' : 'zpět'}: zvolený stát s Českem nesousedí. Přidejte hranice států, kterými se projíždělo, rozhodují o sazbě.`)
      if (s === 'tam' && h.length && h[h.length - 1].stat && h[h.length - 1].stat !== c.cilStat) pozor(`hranice-${h[h.length - 1].id}`, 'Poslední hranice nevede do cílového státu.')
    }
  }
  smer('tam')
  poRade('cil', c.cil.cas, 'příjezd do cíle')
  poRade('zpet', c.zpet.cas, 'odjezd zpět')
  smer('zpet')
  poRade('konec', c.konec.cas, 'konec cesty')
  const od = minuty(c.start.cas), konec = minuty(c.konec.cas)
  if (od !== null && konec !== null) {
    if (konec === od) chyba('konec', 'Konec cesty musí být později než začátek.')
    if (konec - od > 800 * 1440) chyba('konec', 'Cesta delší než dva roky není podporovaná. Zkontrolujte roky.')
  }
  const p = c.preruseni.map(x => ({ x, a: cas(`preruseni-${x.id}`, x.od, 'začátek přerušení'), b: cas(`preruseni-${x.id}`, x.do, 'konec přerušení') }))
  p.forEach(({ x, a, b }, i) => {
    if (a === null || b === null) return
    if (b <= a) chyba(`preruseni-${x.id}`, 'Konec přerušení musí být po jeho začátku.')
    else if (od !== null && konec !== null && (a < od || b > konec)) chyba(`preruseni-${x.id}`, 'Přerušení musí být uvnitř cesty.')
    if (p.some((q, j) => j < i && q.a !== null && q.b !== null && a < q.b && q.a < b)) chyba(`preruseni-${x.id}`, 'Přerušení se překrývají.')
  })
  for (const t of jidlaMimoCestu(c)) pozor('jidla', t)
  for (const x of podezreleRychle(c)) pozor(x.pole, x.text)
  const castka = (pole: string, v: string, nazev: string, povinne = true) => {
    if (!v.trim()) { if (povinne) chyba(pole, `Doplňte: ${nazev}.`); return null }
    const x = naCislo(v)
    if (!x || x.zaporne) { chyba(pole, `${nazev[0].toUpperCase() + nazev.slice(1)} musí být kladné číslo, například 1250,50.`); return null }
    return x
  }
  const menaOk = (pole: string, m: string) => { if (!m.trim()) chyba(pole, 'Vyberte měnu.'); else if (!znamaMena(m)) pozor(pole, `Měna „${m}“ není v seznamu. Zkontrolujte ji, kurz k ní bude potřeba opsat ručně.`) }
  for (const v of c.vydaje) {
    const pole = `vydaj-${v.id}`
    const x = castka(pole, v.castka, 'částka')
    menaOk(pole, v.mena)
    if (v.druh === 'ubytovani' && v.nociAuto && v.noci) pozor(pole, 'Počet nocí je spočítaný z délky cesty (modře). Opravte ho, nebo potvrďte.', true)
    if (v.druh === 'ubytovani') {
      if (!v.noci.trim()) chyba(pole, 'Doplňte počet nocí, určuje limit ubytování.')
      else if (!/^[1-9]\d{0,2}$/.test(v.noci.trim())) chyba(pole, 'Počet nocí musí být celé číslo od 1.')
      else if (od !== null && konec !== null && +v.noci > Math.floor(konec / 1440) - Math.floor(od / 1440)) pozor(pole, 'Nocí je víc, než kolik jich cesta má. Zkontrolujte počet.')
      const l = naCislo(n.limity[oblast(v, c)])
      if (!l || l.zaporne || l.nula) chyba(pole, 'Limit ubytování v Nastavení není platné číslo.')
    }
    if (v.druh === 'ubytovani' && c.preruseni.length && !n.hotelPriPreruseni) {
      if (!v.zaPreruseni.trim()) pozor(pole, 'Cesta je přerušená. Zadejte, kolik z ubytování připadá na dny přerušení, případně 0.')
      else { const q = castka(pole, v.zaPreruseni, 'část za přerušení'); if (q && x && q.porovnej(x) > 0) chyba(pole, 'Část za přerušení je vyšší než celá částka.') }
    }
  }
  const a = c.auto
  if (a.pouzito && a.rezim === 'souhlas') castka('auto-jizdne', a.jizdne, 'cena jízdného')
  if (a.pouzito && a.rezim === 'zadost') {
    castka('auto-spotreba', a.spotreba, 'spotřeba')
    if (!a.jizdy.length) chyba('auto-jizdy', 'Přidejte jízdu s počtem kilometrů.')
    for (const j of a.jizdy) {
      const pole = `jizda-${j.id}`
      if (!/^\d{4}-\d\d-\d\d$/.test(j.datum)) chyba(pole, 'Doplňte datum jízdy, určuje sazbu.')
      else if (c.start.cas.d && c.konec.cas.d && (j.datum < c.start.cas.d || j.datum > c.konec.cas.d)) chyba(pole, 'Datum jízdy je mimo dobu cesty.')
      castka(pole, j.km || '0', 'počet kilometrů'); castka(pole, j.kmZahr || '0', 'počet kilometrů')
      if (!(Number((j.km || '0').replace(',', '.')) || Number((j.kmZahr || '0').replace(',', '.')))) chyba(pole, 'Doplňte počet kilometrů.')
      else if (j.kmAuto) pozor(pole, 'Kilometry zpět jsou převzaté z cesty tam (modře). Opravte je, nebo potvrďte.', true)
    }
    for (const [pole, t] of [['auto-dokladyCR', a.dokladyCR], ['auto-dokladyZahr', a.dokladyZahr]])
      if (!cenyDokladu(t)) chyba(pole, 'Zadejte ceny za jednotku, více cen oddělte středníkem. Například 38,90; 39,50.')
    if (a.dokladyZahr.trim()) menaOk('auto-dokladyZahr', a.menaZahr)
    else if (c.zahranicni && a.palivo !== 'jine' && a.jizdy.some(j => Number(j.kmZahr.replace(',', '.')))) pozor('auto-dokladyZahr', 'Bez ceny ze zahraničí se použije průměrná česká cena z vyhlášky.')
  }
  if (c.zahranicni && c.kapesne.schvaleno) {
    const k = c.kapesne
    if (!k.schvalil.trim()) chyba('kapesne-schvalil', 'Doplňte, kdo kapesné schválil.')
    const mez = 'Procento kapesného musí být větší než 0 a nejvýš 40, například 2 nebo 2,5.'
    if (!k.procento.trim()) chyba('kapesne-procento', 'Doplňte procento kapesného.')
    else if (!platneKapesne(k.procento)) chyba('kapesne-procento', mez)
    for (const [s, p] of Object.entries(k.staty)) if (p.trim() && p !== '0' && !platneKapesne(p)) chyba(`kapesne-stat-${s}`, mez)
  }
  if (c.zaloha.castka.trim()) {
    const x = castka('zaloha', c.zaloha.castka, 'záloha')
    menaOk('zaloha', c.zaloha.mena)
    if (x && !x.nula && !c.zaloha.datum) chyba('zaloha', 'Doplňte den, kdy zaměstnanec zálohu dostal. Určuje kurz.')
    if (x && !x.nula && c.start.cas.d && c.zaloha.datum > c.start.cas.d) pozor('zaloha', 'Záloha je až po začátku cesty. Zkontrolujte datum, určuje kurz.')
  }
  for (const [m, k] of Object.entries(c.kurzy)) if (k.kurz && k.datum === denKurzu(c)) {
    const x = castka(`kurz-${m}`, k.kurz, 'kurz'), y = castka(`kurz-${m}`, k.mnozstvi || '1', 'množství')
    if (x?.nula || y?.nula) chyba(`kurz-${m}`, 'Kurz ani množství nesmí být nula.')
  }
  const auto = predvyplnene(c, n)
  if (auto.length) pozor(`cas-${auto[0]}`, auto.length === 1 ? 'Jeden čas je jen předvyplněný (modře). Opravte ho, nebo potvrďte.' : `Předvyplněné časy (modře): ${auto.length}. Opravte je, nebo potvrďte.`)
  if (!z.some(x => x.chyba)) for (const d of dny(c, n)) {
    // Změna času je poslední neděli v březnu a říjnu ve 2 až 3 h ráno.
    if (/-(03|10)-/.test(d.datum) && new Date(d.datum + 'T00:00:00Z').getUTCDay() === 0 && dalsiDen(d.datum, 7).slice(5, 7) !== d.datum.slice(5, 7)) {
      const pul = Date.parse(d.datum + 'T00:00:00Z') / 60000
      if (od! < pul + 180 && konec! > pul + 120) pozor('start', `V noci na ${+d.datum.slice(8)}. ${+d.datum.slice(5, 7)}. se měnil čas. Aplikace hodinu navíc ani hodinu méně nezapočítává.`)
    }
  }
  return z
}
export { CZ }
