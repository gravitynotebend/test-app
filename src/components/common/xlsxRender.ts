import type { CSSProperties } from "react";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { format as numFmtFormat } from "numfmt";

/**
 * Загрузка книги Excel для предпросмотра «как в оригинале».
 *
 * Помимо текста ExcelJS отдаёт стили ячеек (заливки, шрифты, рамки), однако:
 *  - цвета часто заданы через тему (`theme`/`tint`) или палитру (`indexed`),
 *    а не напрямую через ARGB — их нужно разворачивать в реальный цвет;
 *  - картинки, вставленные в лист, ExcelJS разбирает только если рисунок
 *    записан с префиксом `xdr:` (как делает сам Excel). Файлы из openpyxl и
 *    ряда экспортёров используют пространство имён по умолчанию, на котором
 *    парсер ExcelJS падает целиком.
 *
 * Поэтому картинки и тему мы достаём напрямую из zip-контейнера (JSZip), а грид
 * со стилями берём у ExcelJS, подстраховываясь повторной загрузкой без рисунков.
 */

// --- Цвета: ARGB / тема / индексная палитра / тонирование ---------------------

interface XlColor {
  argb?: string;
  theme?: number;
  tint?: number;
  indexed?: number;
}

function asColor(color: Partial<ExcelJS.Color> | undefined): XlColor | undefined {
  return color as XlColor | undefined;
}

// Палитра темы по умолчанию (Office 2013+), индексы 0..11 — на случай, если
// в книге нет xl/theme/theme1.xml.
const DEFAULT_THEME = [
  "FFFFFF", "000000", "E7E6E6", "44546A",
  "4472C4", "ED7D31", "A5A5A5", "FFC000", "5B9BD5", "70AD47",
  "0563C1", "954F72",
];

// Стандартная индексная палитра Excel (0..63 + системные 64/65).
const INDEXED_PALETTE = [
  "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF",
  "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF",
  "800000", "008000", "000080", "808000", "800080", "008080", "C0C0C0", "808080",
  "9999FF", "993366", "FFFFCC", "CCFFFF", "660066", "FF8080", "0066CC", "CCCCFF",
  "000080", "FF00FF", "FFFF00", "00FFFF", "800080", "800000", "008080", "0000FF",
  "00CCFF", "CCFFFF", "CCFFCC", "FFFF99", "99CCFF", "FF99CC", "CC99FF", "FFCC99",
  "3366FF", "33CCCC", "99CC00", "FFCC00", "FF9900", "FF6600", "666699", "969696",
  "003366", "339966", "003300", "333300", "993300", "993366", "333399", "333333",
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.length === 8 ? hex.slice(2) : hex;
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `${c(r)}${c(g)}${c(b)}`;
}

// Тонирование цвета по спецификации OOXML: правка светлоты (L) в HSL.
function applyTint(hex: string, tint: number): string {
  if (!tint) return hex;
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  const lNew = tint < 0 ? l * (1 + tint) : l * (1 - tint) + tint;
  const hue = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  if (s === 0) {
    const v = lNew * 255;
    return rgbToHex(v, v, v);
  }
  const q = lNew < 0.5 ? lNew * (1 + s) : lNew + s - lNew * s;
  const p = 2 * lNew - q;
  return rgbToHex(hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255);
}

function resolveColor(color: XlColor | undefined, theme: string[]): string | undefined {
  if (!color) return undefined;
  let base: string | undefined;
  if (color.argb) {
    base = color.argb.length === 8 ? color.argb.slice(2) : color.argb;
  } else if (typeof color.theme === "number") {
    base = theme[color.theme] ?? DEFAULT_THEME[color.theme];
  } else if (typeof color.indexed === "number") {
    base = INDEXED_PALETTE[color.indexed];
  }
  if (!base) return undefined;
  if (color.tint) base = applyTint(base, color.tint);
  return `#${base}`;
}

// Тема книги: разбираем <a:clrScheme> в массив индексов 0..11 в том порядке,
// в каком на него ссылается атрибут `theme` у ячеек (lt1/dk1 и lt2/dk2 меняются местами).
function parseThemePalette(themeXml: string | undefined): string[] {
  if (!themeXml) return [...DEFAULT_THEME];
  const scheme = themeXml.match(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/)?.[0];
  if (!scheme) return [...DEFAULT_THEME];
  const read = (name: string): string | undefined => {
    const block = scheme.match(new RegExp(`<a:${name}>([\\s\\S]*?)</a:${name}>`))?.[1];
    if (!block) return undefined;
    return (
      block.match(/<a:srgbClr val="([0-9A-Fa-f]{6})"/)?.[1] ??
      block.match(/<a:sysClr[^>]*lastClr="([0-9A-Fa-f]{6})"/)?.[1]
    );
  };
  const order = ["lt1", "dk1", "lt2", "dk2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];
  return order.map((name, i) => read(name) ?? DEFAULT_THEME[i]);
}

// --- Стили и текст ячейки -----------------------------------------------------

function borderSide(side: Partial<ExcelJS.Border> | undefined, theme: string[]): string | undefined {
  if (!side || !side.style) return undefined;
  const width = side.style === "medium" || side.style === "thick" ? 2 : 1;
  const color = resolveColor(asColor(side.color), theme) ?? "#d0d0d0";
  return `${width}px solid ${color}`;
}

function cellCss(cell: ExcelJS.Cell, theme: string[]): CSSProperties {
  const css: CSSProperties = {};
  const fill = cell.fill as ExcelJS.FillPattern | undefined;
  if (fill && fill.type === "pattern" && fill.pattern === "solid") {
    const bg = resolveColor(asColor(fill.fgColor), theme);
    if (bg) css.background = bg;
  }
  const font = cell.font;
  if (font) {
    if (font.bold) css.fontWeight = 600;
    if (font.italic) css.fontStyle = "italic";
    if (font.size) css.fontSize = Math.round((font.size * 96) / 72);
    if (font.name) css.fontFamily = font.name;
    if (font.underline) css.textDecoration = "underline";
    const fc = resolveColor(asColor(font.color), theme);
    if (fc) css.color = fc;
  }
  const al = cell.alignment;
  if (al?.horizontal) css.textAlign = al.horizontal as CSSProperties["textAlign"];
  if (al?.vertical) css.verticalAlign = al.vertical === "middle" ? "middle" : (al.vertical as CSSProperties["verticalAlign"]);
  if (al?.wrapText) {
    css.whiteSpace = "normal";
    css.wordBreak = "break-word";
  }
  const b = cell.border;
  if (b) {
    const top = borderSide(b.top, theme);
    if (top) css.borderTop = top;
    const bottom = borderSide(b.bottom, theme);
    if (bottom) css.borderBottom = bottom;
    const left = borderSide(b.left, theme);
    if (left) css.borderLeft = left;
    const right = borderSide(b.right, theme);
    if (right) css.borderRight = right;
  }
  return css;
}

// Текст ячейки ровно как в книге: к числам применяется их числовой формат.
function cellText(cell: ExcelJS.Cell): string {
  const v = cell.value;
  let num: number | null = null;
  if (typeof v === "number") {
    num = v;
  } else if (v && typeof v === "object" && "result" in v && typeof v.result === "number") {
    num = v.result;
  }
  const fmt = cell.numFmt;
  if (num !== null && fmt) {
    try {
      const out = numFmtFormat(fmt, num);
      if (typeof out === "string") return out;
    } catch {
      // некорректный формат – падаём на стандартный текст ниже
    }
  }
  return cell.text ?? "";
}

// --- Сетка листа --------------------------------------------------------------

const DEFAULT_COL_PX = 64;
const DEFAULT_ROW_PX = 20;

export interface RenderedCell {
  text: string;
  style: CSSProperties;
  colSpan: number;
  rowSpan: number;
}

export interface SheetImage {
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SheetGrid {
  name: string;
  cols: number[];
  rowHeights: number[];
  rows: { cells: (RenderedCell | null)[] }[];
  images: SheetImage[];
  width: number;
  height: number;
}

function colLetterToNum(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

function parseRange(range: string) {
  const re = /^([A-Z]+)(\d+)$/;
  const [a, b] = range.split(":");
  const ma = re.exec(a)!;
  const mb = re.exec(b ?? a)!;
  return {
    left: colLetterToNum(ma[1]),
    top: parseInt(ma[2], 10),
    right: colLetterToNum(mb[1]),
    bottom: parseInt(mb[2], 10),
  };
}

function buildGrid(ws: ExcelJS.Worksheet, theme: string[]): SheetGrid {
  const key = (r: number, c: number) => `${r}:${c}`;
  const mergeModel = (ws.model as { merges?: string[] }).merges ?? [];
  const merges = mergeModel.map(parseRange);
  const masterSpan = new Map<string, { rs: number; cs: number }>();
  const covered = new Set<string>();
  for (const m of merges) {
    masterSpan.set(key(m.top, m.left), { rs: m.bottom - m.top + 1, cs: m.right - m.left + 1 });
    for (let r = m.top; r <= m.bottom; r++)
      for (let c = m.left; c <= m.right; c++)
        if (!(r === m.top && c === m.left)) covered.add(key(r, c));
  }

  const colCount = Math.max(ws.columnCount, 1);
  const rowCount = Math.max(ws.rowCount, 1);

  const cols: number[] = [];
  for (let c = 1; c <= colCount; c++) {
    const w = ws.getColumn(c).width;
    cols.push(w ? Math.round(w * 7 + 5) : DEFAULT_COL_PX);
  }

  const rowHeights: number[] = [];
  const rows: SheetGrid["rows"] = [];
  for (let r = 1; r <= rowCount; r++) {
    const exRow = ws.getRow(r);
    rowHeights.push(exRow.height ? Math.round((exRow.height * 96) / 72) : DEFAULT_ROW_PX);
    const cells: (RenderedCell | null)[] = [];
    for (let c = 1; c <= colCount; c++) {
      if (covered.has(key(r, c))) {
        cells.push(null);
        continue;
      }
      const cell = exRow.getCell(c);
      const span = masterSpan.get(key(r, c));
      cells.push({
        text: cellText(cell),
        style: cellCss(cell, theme),
        colSpan: span?.cs ?? 1,
        rowSpan: span?.rs ?? 1,
      });
    }
    rows.push({ cells });
  }

  const width = cols.reduce((a, b) => a + b, 0);
  const height = rowHeights.reduce((a, b) => a + b, 0);
  return { name: ws.name, cols, rowHeights, rows, images: [], width, height };
}

// --- Картинки: разбор рисунков из zip-контейнера ------------------------------

const EMU_PER_PX = 9525;

function relAttr(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
}

function tagInner(xml: string, tag: string): string | undefined {
  return xml.match(new RegExp(`<(?:[a-zA-Z]+:)?${tag}\\b[^>]*>([\\s\\S]*?)</(?:[a-zA-Z]+:)?${tag}>`))?.[1];
}

function intTag(xml: string, tag: string): number {
  const inner = tagInner(xml, tag);
  return inner !== undefined ? parseInt(inner, 10) || 0 : 0;
}

interface AnchorPos {
  col: number;
  colOff: number;
  row: number;
  rowOff: number;
}

function parsePos(block: string | undefined): AnchorPos | undefined {
  if (block === undefined) return undefined;
  return {
    col: intTag(block, "col"),
    colOff: intTag(block, "colOff"),
    row: intTag(block, "row"),
    rowOff: intTag(block, "rowOff"),
  };
}

function resolvePath(base: string, target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  const parts = base.split("/").slice(0, -1);
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

async function readRels(zip: JSZip, path: string): Promise<Record<string, { target: string; type: string }>> {
  const file = zip.file(path);
  const out: Record<string, { target: string; type: string }> = {};
  if (!file) return out;
  const xml = await file.async("string");
  for (const m of xml.matchAll(/<Relationship\b[^>]*\/?>/g)) {
    const id = relAttr(m[0], "Id");
    const target = relAttr(m[0], "Target");
    const type = relAttr(m[0], "Type");
    if (id && target) out[id] = { target, type: type ?? "" };
  }
  return out;
}

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  bmp: "image/bmp",
  webp: "image/webp",
  svg: "image/svg+xml",
  tiff: "image/tiff",
  emf: "image/emf",
  wmf: "image/wmf",
};

// Порядок листов из workbook.xml, выровненный с ExcelJS `wb.worksheets`.
async function orderedSheetPaths(zip: JSZip): Promise<string[]> {
  const wbXml = await zip.file("xl/workbook.xml")?.async("string");
  if (!wbXml) return [];
  const rels = await readRels(zip, "xl/_rels/workbook.xml.rels");
  const paths: string[] = [];
  for (const m of wbXml.matchAll(/<sheet\b[^>]*\/?>/g)) {
    const rid = relAttr(m[0], "r:id") ?? relAttr(m[0], "id");
    if (!rid) continue;
    const rel = rels[rid];
    if (rel) paths.push(resolvePath("xl/workbook.xml", rel.target));
  }
  return paths;
}

async function imagesForSheet(zip: JSZip, sheetPath: string, grid: SheetGrid): Promise<SheetImage[]> {
  const relsPath = sheetPath.replace(/([^/]+)$/, "_rels/$1.rels");
  const rels = await readRels(zip, relsPath);
  const drawingRel = Object.values(rels).find((r) => /\/drawing$/.test(r.type));
  if (!drawingRel) return [];
  const drawingPath = resolvePath(sheetPath, drawingRel.target);
  const drawingXml = await zip.file(drawingPath)?.async("string");
  if (!drawingXml) return [];
  const drawingRels = await readRels(zip, drawingPath.replace(/([^/]+)$/, "_rels/$1.rels"));

  const left = (col: number, off = 0): number => {
    let x = 0;
    for (let i = 0; i < col; i++) x += grid.cols[i] ?? DEFAULT_COL_PX;
    return x + off / EMU_PER_PX;
  };
  const top = (row: number, off = 0): number => {
    let y = 0;
    for (let i = 0; i < row; i++) y += grid.rowHeights[i] ?? DEFAULT_ROW_PX;
    return y + off / EMU_PER_PX;
  };

  const images: SheetImage[] = [];
  const anchorRe = /<(?:[a-zA-Z]+:)?(twoCellAnchor|oneCellAnchor|absoluteAnchor)\b[\s\S]*?<\/(?:[a-zA-Z]+:)?\1>/g;
  for (const am of drawingXml.matchAll(anchorRe)) {
    const anchorXml = am[0];
    const kind = am[1];
    const blip = anchorXml.match(/<(?:[a-zA-Z]+:)?blip\b[^>]*\/?>/)?.[0];
    if (!blip) continue;
    const embed = relAttr(blip, "r:embed") ?? relAttr(blip, "embed");
    if (!embed) continue;
    const rel = drawingRels[embed];
    if (!rel) continue;
    const mediaPath = resolvePath(drawingPath, rel.target);
    const mediaFile = zip.file(mediaPath);
    if (!mediaFile) continue;
    const ext = (mediaPath.split(".").pop() ?? "png").toLowerCase();
    const mime = MIME_BY_EXT[ext] ?? "image/png";
    const base64 = await mediaFile.async("base64");
    const src = `data:${mime};base64,${base64}`;

    const from = parsePos(tagInner(anchorXml, "from"));
    if (!from) continue;
    const l = left(from.col, from.colOff);
    const t = top(from.row, from.rowOff);

    let width = 0;
    let height = 0;
    if (kind === "twoCellAnchor") {
      const to = parsePos(tagInner(anchorXml, "to"));
      if (to) {
        width = left(to.col, to.colOff) - l;
        height = top(to.row, to.rowOff) - t;
      }
    }
    if (width <= 0 || height <= 0) {
      const extTag = anchorXml.match(/<(?:[a-zA-Z]+:)?ext\b[^>]*\/?>/)?.[0];
      const cx = extTag ? parseInt(relAttr(extTag, "cx") ?? "0", 10) : 0;
      const cy = extTag ? parseInt(relAttr(extTag, "cy") ?? "0", 10) : 0;
      if (cx && cy) {
        width = cx / EMU_PER_PX;
        height = cy / EMU_PER_PX;
      }
    }
    if (width <= 0 || height <= 0) continue;

    images.push({ src, left: l, top: t, width, height });
    if (l + width > grid.width) grid.width = l + width;
    if (t + height > grid.height) grid.height = t + height;
  }
  return images;
}

// --- Загрузка книги -----------------------------------------------------------

// ExcelJS падает на рисунках без префикса `xdr:`. Если так — вырезаем рисунки
// из контейнера и грузим повторно, чтобы хотя бы сетка со стилями отрисовалась.
async function sanitizeWorkbook(buf: ArrayBuffer): Promise<ExcelJS.Workbook> {
  const zip = await JSZip.loadAsync(buf);
  zip.remove("xl/drawings");
  for (const path of Object.keys(zip.files)) {
    if (/xl\/worksheets\/[^/]+\.xml$/.test(path) && !path.includes("_rels")) {
      const xml = await zip.file(path)!.async("string");
      zip.file(path, xml.replace(/<(?:[a-zA-Z]+:)?drawing\b[^>]*\/>/g, ""));
    }
    if (/xl\/worksheets\/_rels\/[^/]+\.rels$/.test(path)) {
      const xml = await zip.file(path)!.async("string");
      zip.file(path, xml.replace(/<Relationship\b[^>]*Type="[^"]*\/drawing"[^>]*\/>/g, ""));
    }
  }
  const cleaned = await zip.generateAsync({ type: "arraybuffer" });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(cleaned);
  return wb;
}

async function loadWorkbook(buf: ArrayBuffer): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buf);
    return wb;
  } catch {
    return sanitizeWorkbook(buf);
  }
}

export async function loadXlsxSheets(buf: ArrayBuffer): Promise<SheetGrid[]> {
  let zip: JSZip | null = null;
  try {
    zip = await JSZip.loadAsync(buf.slice(0));
  } catch {
    zip = null;
  }

  const themeXml = zip ? await zip.file("xl/theme/theme1.xml")?.async("string") : undefined;
  const theme = parseThemePalette(themeXml ?? undefined);

  const wb = await loadWorkbook(buf);
  const sheets = wb.worksheets.map((ws) => buildGrid(ws, theme));

  if (zip) {
    try {
      const paths = await orderedSheetPaths(zip);
      for (let i = 0; i < sheets.length; i++) {
        const path = paths[i];
        if (!path) continue;
        sheets[i].images = await imagesForSheet(zip, path, sheets[i]);
      }
    } catch {
      // не удалось разобрать рисунки — показываем хотя бы таблицу
    }
  }

  return sheets;
}
