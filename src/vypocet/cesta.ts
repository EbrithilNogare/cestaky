import { NULA, Zlomek, naCislo, penize, soucet } from './zlomek'
import { nahradaAuta, type Polozka } from './auto'
import { zkontroluj, type Zprava } from './kontrola'
import { denKurzu, duvodKurzu, najdiKurz, zachovana, ZACHOVANE, type Kurz, type Listky } from './meny'
import { ChybaVypoctu, ceskeDatum, type Sazby } from './sazby'
import { stravne, type VysledekDne } from './stravne'
import { limitUbytovani, menaLimitu, oblast } from './ubytovani'
import type { Cesta, DruhVydaje, Nastaveni } from './typy'

export type Vysledek = {
  zpravy: Zprava[]
  dny: VysledekDne[]
  polozky: Polozka[]
  /** Součet v každé měně. */
  meny: { mena: string; castka: Zlomek; kurz: Kurz | null; kc: Zlomek | null }[]
  /** Jen pro kontrolu, takhle se nevyplácí. */
  celkemKc: Zlomek | null
  zaloha: { castka: Zlomek; mena: string; kc: Zlomek | null; kurz: Kurz | null } | null
  /** Konečné částky podle měn. Kladné dostane zaměstnanec, záporné vrací. Null, když chybí kurz. */
  vyplata: { mena: string; castka: Zlomek | null }[]
  denKurzu: string
  duvodKurzu: string
  /** Měny, jejichž kurz výpočet potřebuje, i jen kvůli limitu ubytování. */
  potrebneMeny: string[]
  /** Celé stravné, uvádí se vždy, i nulové. */
  stravne: { tuz: Zlomek; zahr: { mena: string; castka: Zlomek }[] }
  /** Zahraniční stravné podle zákona, liší-li se kvůli pravidlu cílového státu. */
  podleZakona: { mena: string; castka: Zlomek }[] | null
}
export const VYDAJE: Record<DruhVydaje, string> = { jizdne: 'Jízdenka, letenka, taxi', ubytovani: 'Ubytování', mhd: 'Městská doprava', vedlejsi: 'Vedlejší výdaj' }

function podleMen(p: { mena: string; castka: Zlomek }[]) {
  const m = new Map<string, Zlomek>()
  for (const x of p) m.set(x.mena, (m.get(x.mena) ?? NULA).plus(x.castka))
  return [...m].map(([mena, castka]) => ({ mena, castka })).sort((a, b) => +(b.mena === 'CZK') - +(a.mena === 'CZK') || a.mena.localeCompare(b.mena))
}
/** Součet amortizace a pohonných hmot za celou cestu. Částky už jsou v položkách, znovu se nepřičítají. */
export function autoCelkem(polozky: Polozka[]) {
  return (['km', 'palivo'] as const).flatMap(druh => {
    const p = polozky.filter(x => x.auto?.druh === druh)
    return p.length ? [{ druh, mnozstvi: soucet(p.map(x => x.auto!.mnozstvi)), jednotka: p[0].auto!.jednotka, castky: podleMen(p) }] : []
  })
}
const zahranicni = (d: VysledekDne[]) => podleMen(d.flatMap(x => x.zahr ? [{ mena: x.zahr.mena, castka: x.zahr.castka.plus(x.zahr.kapesne) }] : []))

export function spocitej(c: Cesta, n: Nastaveni, s: Sazby, listky: Listky): Vysledek {
  const zpravy = zkontroluj(c, n)
  const prazdny: Vysledek = { zpravy, dny: [], polozky: [], meny: [], celkemKc: null, zaloha: null, vyplata: [], denKurzu: denKurzu(c), duvodKurzu: duvodKurzu(c), potrebneMeny: [], stravne: { tuz: NULA, zahr: [] }, podleZakona: null }
  if (zpravy.some(z => z.chyba)) return prazdny
  try {
    const dny = stravne(c, n, s)
    const polozky: Polozka[] = []
    const tuz = soucet(dny.map(d => d.tuz?.castka ?? NULA))
    if (!tuz.nula) polozky.push({ popis: 'Tuzemské stravné', detail: '', castka: tuz, mena: 'CZK', skupina: 'stravne' })
    for (const x of podleMen(dny.flatMap(d => d.zahr ? [{ mena: d.zahr.mena, castka: d.zahr.castka }] : []))) polozky.push({ popis: 'Zahraniční stravné', detail: '', ...x, skupina: 'stravne' })
    for (const x of podleMen(dny.flatMap(d => d.zahr && !d.zahr.kapesne.nula ? [{ mena: d.zahr.mena, castka: d.zahr.kapesne }] : []))) polozky.push({ popis: 'Kapesné', detail: '', ...x, skupina: 'kapesne' })
    polozky.push(...nahradaAuta(c, n, s))
    const kurzy = new Map<string, Kurz | null>()
    const potrebne = new Set<string>()
    const nutny = (m: string) => { if (m !== 'CZK') potrebne.add(m); return kurz(m) }
    const kurz = (m: string) => { if (!kurzy.has(m)) kurzy.set(m, najdiKurz(m, c, listky)); return kurzy.get(m)! }
    let limitNeznamy = false
    for (const v of c.vydaje) {
      const cela = naCislo(v.castka)!, minus = v.druh === 'ubytovani' && c.preruseni.length && !n.hotelPriPreruseni ? naCislo(v.zaPreruseni || '0') ?? NULA : NULA
      if (v.druh === 'ubytovani') {
        const l = limitUbytovani(v, minus, c, n, v.mena === menaLimitu(oblast(v, c)) ? kurz : nutny)
        if (!l.limit) { limitNeznamy = true; zpravy.push({ pole: `vydaj-${v.id}`, chyba: false, text: 'Limit ubytování nejde ověřit, chybí kurz ČNB.' }) }
        else if (!l.neproplaceno.nula) zpravy.push({ pole: `vydaj-${v.id}`, chyba: false, limit: true, uPole: true, text: `Ubytování je o ${penize(l.prekroceni, v.mena)} nad limitem. ${v.souhlas ? 'Doplňte, kdo vyšší cenu schválil, jinak se rozdíl neuzná.' : 'Bez souhlasu nadřízeného se rozdíl neuzná.'}` })
        polozky.push({ popis: v.popis || VYDAJE.ubytovani, detail: v.popis ? VYDAJE.ubytovani : '', castka: cela.minus(minus).minus(l.neproplaceno), mena: v.mena, skupina: 'ubytovani', limit: l })
        continue
      }
      polozky.push({ popis: v.popis || VYDAJE[v.druh], detail: v.popis ? VYDAJE[v.druh] : '', castka: cela, mena: v.mena, skupina: v.druh, datum: v.datum })
    }
    for (const d of dny) if (d.zahr?.neuvedene) zpravy.push({ pole: 'cilStat', chyba: false, text: `Vyhláška pro ${ceskeDatum(d.den.datum)} zvolené území neuvádí. Použila se sazba pro neuvedená území.` })
    if (dny[0]?.slouceno && dny[0].den.datum.slice(0, 4) !== dny[1].den.datum.slice(0, 4)) zpravy.push({ pole: 'konec', chyba: false, text: 'Dva dny přes Nový rok se počítají dohromady sazbou dne odjezdu. Ověřte s účetní.' })

    const meny = podleMen(polozky).map(x => { const k = kurz(x.mena); return { ...x, kurz: k, kc: k && x.castka.krat(k.zaJednotku) } })
    const celkemKc = !limitNeznamy && meny.every(m => m.kc) ? soucet(meny.map(m => m.kc!)) : null
    const zc = naCislo(c.zaloha.castka || '0')!
    for (const m of [...meny.map(x => x.mena), ...(zc.nula ? [] : [c.zaloha.mena])]) if (!zachovana(m)) potrebne.add(m)
    const zk = zc.nula ? null : kurz(c.zaloha.mena)
    const zaloha = zc.nula ? null : { castka: zc, mena: c.zaloha.mena, kc: zk && zc.krat(zk.zaJednotku), kurz: zk }
    // Zachované měny se vyplácejí zvlášť, ostatní se přičtou ke korunám. Záloha se odečte v měně, ve které byla vyplacená.
    const vyplata: Vysledek['vyplata'] = []
    const pohyby = [...meny, ...(zaloha ? [{ mena: zaloha.mena, castka: NULA.minus(zaloha.castka), kc: zaloha.kc && NULA.minus(zaloha.kc) }] : [])]
    for (const m of ZACHOVANE) {
      const casti = pohyby.filter(x => x.mena === m).map(x => x.castka as Zlomek | null)
      if (m === 'CZK') casti.push(...pohyby.filter(x => !zachovana(x.mena)).map(x => x.kc))
      if (!casti.length) continue
      const s = casti.every(x => x) && !limitNeznamy ? soucet(casti as Zlomek[]) : null
      vyplata.push({ mena: m, castka: s && m === 'CZK' ? (s.zaporne ? NULA.minus(s.abs().nahoru()) : s.nahoru()) : s })
    }
    const nenulove = vyplata.filter(x => !x.castka || !x.castka.nula)
    vyplata.splice(0, vyplata.length, ...(nenulove.length ? nenulove : [{ mena: 'CZK', castka: NULA }]))
    let podleZakona: Vysledek['podleZakona'] = null
    if (n.tranzitCil && c.zahranicni) {
      const z = zahranicni(stravne(c, { ...n, tranzitCil: false }, s)), t = (a: typeof z) => a.map(x => x.mena + x.castka.text(6)).join()
      if (t(z) !== t(zahranicni(dny))) podleZakona = z
    }
    const celeStravne = { tuz, zahr: podleMen(dny.flatMap(d => d.zahr ? [{ mena: d.zahr.mena, castka: d.zahr.castka }] : [])) }
    return { stravne: celeStravne, potrebneMeny: [...potrebne], duvodKurzu: duvodKurzu(c), zpravy, dny, polozky, meny, celkemKc, zaloha, vyplata, denKurzu: denKurzu(c), podleZakona }
  } catch (e) {
    if (!(e instanceof ChybaVypoctu)) throw e
    zpravy.push({ pole: 'vypocet', text: e.message, chyba: true })
    return prazdny
  }
}
