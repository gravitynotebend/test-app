import { useMemo } from "react";
import { Icon, addCollection } from "@iconify/react";
import fileIcons from "./fileIcons.json";

// Register the offline vscode-icons subset once at module load
addCollection(fileIcons as Parameters<typeof addCollection>[0]);

const vi = (name: string) => `vscode-icons:${name}`;

type FileExt =
  | "pdf"
  | "doc" | "docx"
  | "xls" | "xlsx"
  | "ppt" | "pptx"
  | "jpg" | "jpeg" | "png" | "gif" | "svg" | "webp"
  | "zip" | "rar" | "7z"
  | "mp4" | "avi" | "mov"
  | "mp3" | "wav"
  | "xml" | "html" | "csv" | "json"
  | "txt" | "rtf";

interface FileTypeMeta {
  icon: string;
  label: string;
  color: string;
}

const extMap: Record<FileExt, FileTypeMeta> = {
  pdf: { icon: vi("file-type-pdf2"), label: "PDF", color: "#E03C31" },
  doc: { icon: vi("file-type-word"), label: "DOC", color: "#2B579A" },
  docx: { icon: vi("file-type-word"), label: "DOCX", color: "#2B579A" },
  xls: { icon: vi("file-type-excel"), label: "XLS", color: "#217346" },
  xlsx: { icon: vi("file-type-excel"), label: "XLSX", color: "#217346" },
  ppt: { icon: vi("file-type-powerpoint"), label: "PPT", color: "#D24726" },
  pptx: { icon: vi("file-type-powerpoint"), label: "PPTX", color: "#D24726" },
  jpg: { icon: vi("file-type-image"), label: "JPG", color: "#4C8BF5" },
  jpeg: { icon: vi("file-type-image"), label: "JPEG", color: "#4C8BF5" },
  png: { icon: vi("file-type-image"), label: "PNG", color: "#4C8BF5" },
  gif: { icon: vi("file-type-image"), label: "GIF", color: "#4C8BF5" },
  svg: { icon: vi("file-type-image"), label: "SVG", color: "#FFB13B" },
  webp: { icon: vi("file-type-image"), label: "WEBP", color: "#4C8BF5" },
  zip: { icon: vi("file-type-zip"), label: "ZIP", color: "#7B68AE" },
  rar: { icon: vi("file-type-zip"), label: "RAR", color: "#7B68AE" },
  "7z": { icon: vi("file-type-zip"), label: "7Z", color: "#7B68AE" },
  mp4: { icon: vi("file-type-video"), label: "MP4", color: "#8E44AD" },
  avi: { icon: vi("file-type-video"), label: "AVI", color: "#8E44AD" },
  mov: { icon: vi("file-type-video"), label: "MOV", color: "#8E44AD" },
  mp3: { icon: vi("file-type-audio"), label: "MP3", color: "#1ABC9C" },
  wav: { icon: vi("file-type-audio"), label: "WAV", color: "#1ABC9C" },
  xml: { icon: vi("file-type-xml"), label: "XML", color: "#E44D26" },
  html: { icon: vi("file-type-html"), label: "HTML", color: "#E44D26" },
  csv: { icon: vi("file-type-excel"), label: "CSV", color: "#217346" },
  json: { icon: vi("file-type-json"), label: "JSON", color: "#6B7280" },
  txt: { icon: vi("file-type-text"), label: "TXT", color: "#6B7280" },
  rtf: { icon: vi("file-type-text"), label: "RTF", color: "#6B7280" },
};

const defaultMeta: FileTypeMeta = { icon: vi("default-file"), label: "FILE", color: "#6B7280" };

function resolveExt(ext: string): FileTypeMeta {
  return (extMap as Record<string, FileTypeMeta>)[ext.toLowerCase()] ?? defaultMeta;
}

interface FileTypeIconProps {
  ext: string;
  size?: number;
  /** Render as a compact badge with extension label instead of just the icon */
  badge?: boolean;
}

export function FileTypeIcon({ ext, size = 22, badge = false }: FileTypeIconProps) {
  const meta = useMemo(() => resolveExt(ext), [ext]);

  if (!badge) {
    return <Icon icon={meta.icon} width={size} height={size} style={{ flex: "none" }} />;
  }

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        lineHeight: 1,
        flex: "none",
      }}
    >
      <Icon icon={meta.icon} width={size} height={size} style={{ flex: "none" }} />
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.04em",
          color: meta.color,
        }}
      >
        {meta.label}
      </span>
    </span>
  );
}

/** Resolve brand color for a file extension (useful for backgrounds, dots, etc.) */
export function fileTypeColor(ext: string): string {
  return resolveExt(ext).color;
}
