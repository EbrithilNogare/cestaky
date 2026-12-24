/** Veřejný klíč Web3Forms. Umí jen poslat zprávu na e-mail správce, ne číst hlášení. */
const KLIC = '4b6ea502-e73d-4276-94bb-6e1f0af4e23a'
const ADRESA = 'https://api.web3forms.com/submit'
declare const __VERZE__: string

export type Hlaseni = { popis: string; zadano: string; cekano: string; jmeno: string; email: string; past: boolean }
export const prazdneHlaseni = (): Hlaseni => ({ popis: '', zadano: '', cekano: '', jmeno: '', email: '', past: false })

export const chybaHlaseni = (h: Hlaseni) =>
  !h.popis.trim() ? 'Napište, co nefunguje nebo co byste zlepšili.'
    : h.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(h.email.trim()) ? 'E-mail není ve správném tvaru.' : ''

export function textHlaseni(h: Hlaseni) {
  const casti: [string, string][] = [['Co nefunguje nebo co zlepšit', h.popis], ['Co bylo zadáno a co aplikace spočítala', h.zadano], ['Co člověk čekal', h.cekano], ['Jméno', h.jmeno], ['E-mail', h.email], ['Verze', __VERZE__], ['Prohlížeč', navigator.userAgent]]
  return casti.filter(([, t]) => t.trim()).map(([n, t]) => `${n}:\n${t.trim()}`).join('\n\n')
}

/** Vrací prázdný text, nebo důvod, proč se hlášení neposlalo. */
export async function posliHlaseni(h: Hlaseni): Promise<string> {
  const email = h.email.trim()
  try {
    const r = await fetch(ADRESA, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ access_key: KLIC, subject: 'Cesťáky: hlášení z aplikace', from_name: 'Cesťáky', message: textHlaseni(h), ...(email && { email }), ...(h.past && { botcheck: true }) }),
    })
    if (r.status === 429) return 'Služba teď další hlášení nepřijímá.'
    const x = await r.json().catch(() => null)
    return r.ok && x?.success === true ? '' : 'Služba hlášení nepřijala.'
  } catch { return 'Nepodařilo se spojit se službou, která hlášení doručuje.' }
}
