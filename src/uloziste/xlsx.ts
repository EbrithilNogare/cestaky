/** Nejmenší platný sešit Excelu s jedním listem. Texty se nikdy nevykládají jako vzorce. */
export type Bunka = string | { cislo: string } | { datum: string }

const xml = (s: string) => s.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]!)
const sloupec = (i: number): string => (i >= 26 ? sloupec(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26)
const TABULKA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n })
export const crc32 = (b: Uint8Array) => { let c = ~0; for (const x of b) c = TABULKA[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 }

function zip(soubory: [string, string][]): Uint8Array<ArrayBuffer> {
  const e = new TextEncoder(), casti: Uint8Array[] = [], obsah: Uint8Array[] = []
  let misto = 0
  const hlavicka = (podpis: number, pole: [number, 2 | 4][]) => {
    const b = new DataView(new ArrayBuffer(4 + pole.reduce((s, p) => s + p[1], 0)))
    b.setUint32(0, podpis, true)
    let i = 4
    for (const [v, n] of pole) { if (n === 2) b.setUint16(i, v, true); else b.setUint32(i, v, true); i += n }
    return new Uint8Array(b.buffer)
  }
  for (const [nazev, text] of soubory) {
    const n = e.encode(nazev), d = e.encode(text)
    // Bez komprese, datum 1. 1. 1980.
    const spolecne: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc32(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]]
    const h = hlavicka(0x04034b50, spolecne)
    casti.push(h, n, d)
    obsah.push(hlavicka(0x02014b50, [[20, 2], ...spolecne, [0, 2], [0, 2], [0, 2], [0, 4], [misto, 4]]), n)
    misto += h.length + n.length + d.length
  }
  const delka = obsah.reduce((s, x) => s + x.length, 0)
  const vse = [...casti, ...obsah, hlavicka(0x06054b50, [[0, 2], [0, 2], [soubory.length, 2], [soubory.length, 2], [delka, 4], [misto, 4], [0, 2]])]
  const r = new Uint8Array(vse.reduce((s, x) => s + x.length, 0))
  let i = 0
  for (const x of vse) { r.set(x, i); i += x.length }
  return r
}

export function sesit(list: string, hlavicky: string[], radky: Bunka[][]): Uint8Array<ArrayBuffer> {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', N = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', O = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', B = 'http://schemas.openxmlformats.org/package/2006', M = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
  const text = (r: string, s: string, styl = 0) => s ? `<c r="${r}" t="inlineStr" s="${styl}"><is><t xml:space="preserve">${xml(s)}</t></is></c>` : ''
  const bunka = (b: Bunka, r: string) => typeof b === 'string' ? text(r, b)
    : 'cislo' in b ? `<c r="${r}" s="2"><v>${Number(b.cislo)}</v></c>`
      : `<c r="${r}" s="3"><v>${Date.parse(b.datum + 'T00:00:00Z') / 864e5 + 25569}</v></c>`
  const delka = (b: Bunka) => typeof b === 'string' ? b.length : 11
  const sirky = hlavicky.map((h, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(45, Math.max(h.length, ...radky.map(r => delka(r[i]))) + 3)}" customWidth="1"/>`).join('')
  const data = [hlavicky.map((h, i) => text(sloupec(i) + 1, h, 1)), ...radky.map((r, j) => r.map((b, i) => bunka(b, sloupec(i) + (j + 2))))]
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="${B}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${M}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${M}styles+xml"/></Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${B}/relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${N}" xmlns:r="${O}"><sheets><sheet name="${xml(list)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${B}/relationships"><Relationship Id="rId1" Type="${O}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${O}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="${N}"><numFmts count="1"><numFmt numFmtId="164" formatCode="d\\.\\ m\\.\\ yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `${X}<worksheet xmlns="${N}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${sirky}</cols><sheetData>${data.map((r, i) => `<row r="${i + 1}" ht="15" customHeight="1">${r.join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${sloupec(hlavicky.length - 1)}${radky.length + 1}"/></worksheet>`],
  ])
}
