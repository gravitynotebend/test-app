/**
 * Сопоставление расширения документа с демонстрационным образцом.
 * В реальной системе сюда подставляется ссылка на оригинал из хранилища.
 */
export type DocKind = "pdf" | "docx" | "xlsx" | "image" | "unsupported";

export function kindForExt(extRaw: string): DocKind {
  const ext = extRaw.toLowerCase().replace(/^\./, "");
  if (ext === "pdf") return "pdf";
  if (["docx", "doc", "rtf", "odt"].includes(ext)) return "docx";
  if (["xlsx", "xls", "csv", "ods"].includes(ext)) return "xlsx";
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "tiff"].includes(ext)) return "image";
  return "unsupported";
}

export function sampleForExt(extRaw: string): string | null {
  switch (kindForExt(extRaw)) {
    case "pdf":
      return "/samples/invoice.pdf";
    case "docx":
      return "/samples/act.docx";
    case "xlsx":
      return "/samples/register.xlsx";
    case "image":
      return "/samples/receipt.png";
    default:
      return null;
  }
}

export function extFromName(name: string): string {
  return name.includes(".") ? (name.split(".").pop() ?? "") : "";
}
