/** Přesná čísla jako zlomek. Zaokrouhluje se až výsledná částka. */
export class Zlomek {
  private constructor(readonly c: bigint, readonly j: bigint) {}
  static z(c: bigint, j = 1n): Zlomek {
    if (j === 0n) throw new Error('Dělení nulou')
    if (j < 0n) { c = -c; j = -j }
    let a = c < 0n ? -c : c, b = j
    while (b) [a, b] = [b, a % b]
    return a > 1n ? new Zlomek(c / a, j / a) : new Zlomek(c, j)
  }
  /** Přijímá i český zápis „1 234,50“. */
  static cislo(v: string | number): Zlomek {
    const n = naCislo(String(v))
    if (n === null) throw new Error(`„${v}“ není číslo`)
    return n
  }
  plus(o: Zlomek) { return Zlomek.z(this.c * o.j + o.c * this.j, this.j * o.j) }
  minus(o: Zlomek) { return Zlomek.z(this.c * o.j - o.c * this.j, this.j * o.j) }
  krat(o: Zlomek) { return Zlomek.z(this.c * o.c, this.j * o.j) }
  deleno(o: Zlomek) { return Zlomek.z(this.c * o.j, this.j * o.c) }
  porovnej(o: Zlomek) { const d = this.c * o.j - o.c * this.j; return d > 0n ? 1 : d < 0n ? -1 : 0 }
  get nula() { return this.c === 0n }
  get zaporne() { return this.c < 0n }
  abs() { return this.zaporne ? Zlomek.z(-this.c, this.j) : this }
  /** Celé jednotky směrem nahoru. */
  nahoru(): Zlomek {
    const q = this.c / this.j
    return Zlomek.z(this.c > 0n && this.c % this.j ? q + 1n : q)
  }
  /** Matematicky zaokrouhlený zápis s tečkou, např. „128.33“. */
  text(mist = 2): string {
    const m = 10n ** BigInt(mist), a = this.abs()
    const s = ((a.c * m * 2n + a.j) / (a.j * 2n)).toString().padStart(mist + 1, '0')
    const t = mist ? `${s.slice(0, -mist)}.${s.slice(-mist)}` : s
    return this.zaporne && /[1-9]/.test(t) ? '-' + t : t
  }
}
export const NULA = Zlomek.z(0n)
export const JEDNA = Zlomek.z(1n)
export const zl = Zlomek.cislo
export const soucet = (a: Zlomek[]) => a.reduce((x, y) => x.plus(y), NULA)
export const procent = (p: string | number) => zl(p).deleno(zl(100))

export function naCislo(v: string): Zlomek | null {
  const m = /^(-?)(\d+)(?:[.,](\d+))?$/.exec(v.replace(/[\s\u00a0]/g, ''))
  if (!m) return null
  const d = m[3] ?? ''
  const c = BigInt(m[2] + d)
  return Zlomek.z(m[1] ? -c : c, 10n ** BigInt(d.length))
}

const nbsp = '\u00a0'
/** Částka česky, například „2 400,00 Kč“. */
export function penize(z: Zlomek, mena: string, mist = 2) {
  const [c, d] = z.text(mist).split('.')
  return `${c.replace(/\B(?=(\d{3})+$)/g, nbsp)}${d ? ',' + d : ''}${nbsp}${mena === 'CZK' ? 'Kč' : mena}`.replace('-', '−')
}
