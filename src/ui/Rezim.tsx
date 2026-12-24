import { useEffect, useState } from 'preact/hooks'

const KLIC = 'cestaky-rezim'
const system = matchMedia('(prefers-color-scheme: dark)')
type Barvy = 'light' | 'dark'
const ulozeny = (): Barvy | null => { try { const x = localStorage.getItem(KLIC); return x === 'light' || x === 'dark' ? x : null } catch { return null } }
const platny = (): Barvy => ulozeny() ?? (system.matches ? 'dark' : 'light')

/** Bez ruční volby se řídí počítačem. Ruční volba, která se s ním shoduje, se neukládá. */
export function Rezim() {
  const [r, setR] = useState<Barvy>(platny)
  useEffect(() => { document.documentElement.dataset.rezim = r }, [r])
  useEffect(() => {
    const f = () => setR(platny())
    system.addEventListener('change', f); addEventListener('storage', f)
    return () => { system.removeEventListener('change', f); removeEventListener('storage', f) }
  }, [])
  const prepni = () => {
    const n: Barvy = r === 'dark' ? 'light' : 'dark'
    try { if ((n === 'dark') === system.matches) localStorage.removeItem(KLIC); else localStorage.setItem(KLIC, n) } catch { /* volba platí do zavření */ }
    setR(n)
  }
  const popis = r === 'dark' ? 'Zapnout denní režim' : 'Zapnout noční režim'
  return <button type="button" class="rezim" onClick={prepni} aria-label={popis} title={popis}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {r === 'dark' ? <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></> : <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />}
    </svg></button>
}
