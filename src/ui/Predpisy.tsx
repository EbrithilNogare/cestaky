/** Odkaz na předpis v oficiální e-Sbírce. Všechny paragrafy v aplikaci patří do zákoníku práce. */
const eSbirka = (rok: string, cislo: string) => `https://e-sbirka.gov.cz/sb/${rok}/${cislo}`
const ZAKONIK_PRACE = eSbirka('2006', '262')
const ZMINKA = /(§ \d+[a-z]?(?: odst\. \d+)?(?: zákoníku práce)?|\d{1,4}\/(?:19|20)\d\d(?: Sb\.)?)/

/** Rozdělí text na obyčejné části a zmínky o předpisech s adresou. */
export function zminky(text: string): { text: string; url?: string }[] {
  return text.split(ZMINKA).map((t, i) => {
    if (!(i % 2)) return { text: t }
    const c = /^(\d+)\/(\d{4})/.exec(t)
    return { text: t, url: c ? eSbirka(c[2], c[1]) : ZAKONIK_PRACE }
  }).filter(x => x.text)
}

export const Predpisy = ({ text }: { text: string }) => <>{zminky(text).map(x => x.url ? <a class="predpis" href={x.url} target="_blank" rel="noopener noreferrer">{x.text}</a> : x.text)}</>
