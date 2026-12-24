import { CZ, type Cas, type Cesta, type Hranice, type Let, type Nastaveni } from './typy'
export const VYCHOZI_UCEL = 'pracovní'
export const noveId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
export const bezCasu = (): Cas => ({ d: '', t: '' })
export const novaHranice = (stat = '', odhad = false): Hranice => ({ id: noveId(), stat, cas: bezCasu(), odhad })
export const novyLet = (stat = ''): Let => ({ id: noveId(), stat, odlet: bezCasu(), prilet: bezCasu() })
export const VYCHOZI_NASTAVENI: Nastaveni = {
  sfera: 'soukroma', odhadHodin: '2', tranzitCil: false, hotelPriPreruseni: false, limity: { cz: '1500', evropa: '180', svet: '200' }, firma: [], jmeno: '',
  auto: { vozidlo: 'osobni', palivo: 'ba95', spotreba: '' },
}
/** Kopie nepřebírá číslo příkazu, schválení ani ruční kurzy, patří k původní cestě. */
export function kopieCesty(c: Cesta): Cesta {
  const n = novaCesta(VYCHOZI_NASTAVENI)
  return { ...structuredClone(c), id: noveId(), upraveno: n.upraveno, stav: 'nova', prislo: '', cislo: '', kapesne: n.kapesne, kurzy: {}, vydaje: structuredClone(c.vydaje).map(v => ({ ...v, souhlas: false, souhlasil: '' })) }
}
export function novaCesta(n: Nastaveni): Cesta {
  return {
    id: noveId(), stav: 'nova', prislo: '', cislo: '', jmeno: n.jmeno, ucel: VYCHOZI_UCEL, zahranicni: false, dopravaTam: 'auto', dopravaZpet: 'auto', zpetRucne: false,
    start: { misto: '', cas: bezCasu() }, cil: { misto: '', cas: bezCasu() }, cilStat: '', zpet: { misto: '', cas: bezCasu() }, konec: { misto: '', cas: bezCasu() },
    hraniceTam: [novaHranice('', true)], hraniceZpet: [novaHranice(CZ, true)], letyTam: [novyLet()], letyZpet: [novyLet(CZ)],
    preruseni: [], jidla: {}, statDne: {}, vydaje: [],
    auto: { pouzito: false, rezim: 'zadost', prives: false, jizdy: [], dokladyCR: '', dokladyZahr: '', menaZahr: 'EUR', jizdne: '', ...n.auto },
    kapesne: { schvaleno: false, schvalil: '', procento: '', staty: {} },
    zaloha: { castka: '', mena: 'CZK', datum: '' }, kurzy: {}, upraveno: new Date().toISOString(),
  }
}
