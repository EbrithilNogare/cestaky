import type { Vysledek } from '../vypocet/cesta'
import { bezDiakritiky } from '../vypocet/hledani'
import { ZACHOVANE } from '../vypocet/meny'
import { naCislo } from '../vypocet/zlomek'
import { STAVY, type Cesta } from '../vypocet/typy'
import { sesit, type Bunka } from './xlsx'

/** Každé slovo dotazu musí být někde v údajích cesty. */
export function odpovida(c: Cesta, stat: string, dotaz: string) {
  const t = bezDiakritiky([c.cislo, c.jmeno, c.ucel, c.cil.misto, c.zahranicni ? stat : 'Česko'].join(' '))
  return bezDiakritiky(dotaz).split(/\s+/).every(s => t.includes(s))
}
export function tabulka(cesty: { c: Cesta; v: Vysledek; stat: string }[]): { hlavicky: string[]; radky: Bunka[][] } {
  const meny = [...new Set(cesty.flatMap(x => x.v.meny.map(m => m.mena)))].sort((a, b) => +(b === 'CZK') - +(a === 'CZK') || a.localeCompare(b))
  const vyplata = ZACHOVANE.filter(m => cesty.some(x => x.v.vyplata.some(y => y.mena === m && y.castka)))
  const datum = (d: string): Bunka => /^\d{4}-\d\d-\d\d$/.test(d) ? { datum: d } : ''
  return {
    hlavicky: ['Číslo příkazu', 'Zaměstnanec', 'Cíl', 'Stát', 'Účel', 'Začátek', 'Konec', 'Stav', ...meny.map(m => `Náhrady ${m}`), 'Záloha', 'Měna zálohy', ...vyplata.map(m => `K výplatě ${m} (minus = vrací)`), 'Poznámka'],
    radky: cesty.map(({ c, v, stat }) => {
      const castka = (x?: { castka: { text(m: number): string } | null }): Bunka => x?.castka ? { cislo: x.castka.text(2) } : ''
      const z = naCislo(c.zaloha.castka), mam = !!z && !z.nula
      return [c.cislo, c.jmeno, c.cil.misto, c.zahranicni ? stat : 'Česko', c.ucel, datum(c.start.cas.d), datum(c.konec.cas.d), STAVY[c.stav],
        ...meny.map(m => castka(v.meny.find(x => x.mena === m))), mam ? { cislo: z.text(2) } : '', mam ? c.zaloha.mena : '',
        ...vyplata.map(m => castka(v.vyplata.find(x => x.mena === m))),
        v.zpravy.some(x => x.chyba) ? 'Neúplná cesta, částky nejsou spočítané' : v.vyplata.some(x => !x.castka) ? 'Chybí kurz ČNB' : '']
    }),
  }
}
export function prehledXlsx(cesty: Parameters<typeof tabulka>[0]) {
  const t = tabulka(cesty)
  return sesit('Cesty', t.hlavicky, t.radky)
}
