import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { renderAsync } from "docx-preview";
import { Empty, Typography, theme as antdTheme } from "antd";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import { CircleSpinner } from "@/components/common/Spinner";
import { kindForExt } from "@/components/common/docSamples";
import { loadXlsxSheets, type SheetGrid } from "@/components/common/xlsxRender";

const { Text } = Typography;

// pdf.js worker – берётся из пакета, грузится только внутри этого ленивого чанка.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export type ViewMode = "paged" | "scroll";

interface RendererProps {
  src: string;
  ext: string;
  zoom: number;
  page: number;
  viewMode: ViewMode;
  onNumPages?: (n: number) => void;
}

function Loader({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: 48 }}>
      <CircleSpinner size={36} />
      <Text type="secondary" style={{ fontSize: 13 }}>{label}</Text>
    </div>
  );
}

function PdfView({ src, zoom, page, viewMode, onNumPages }: RendererProps) {
  const [numPages, setNumPages] = useState(0);
  return (
    <Document
      file={src}
      loading={<Loader label="Загружаем PDF…" />}
      error={<Empty description="Не удалось открыть PDF" />}
      onLoadSuccess={({ numPages: n }) => {
        setNumPages(n);
        onNumPages?.(n);
      }}
    >
      {viewMode === "scroll" ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          {Array.from({ length: numPages }, (_, i) => (
            <Page
              key={i + 1}
              pageNumber={i + 1}
              scale={zoom / 100}
              renderTextLayer
              renderAnnotationLayer
              loading={<Loader label="Рендеринг страницы…" />}
              className="doc-page"
            />
          ))}
        </div>
      ) : (
        <Page
          pageNumber={Math.min(page, numPages || 1)}
          scale={zoom / 100}
          renderTextLayer
          renderAnnotationLayer
          loading={<Loader label="Рендеринг страницы…" />}
          className="doc-page"
        />
      )}
    </Document>
  );
}

function DocxView({ src, zoom, page, viewMode, onNumPages }: RendererProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sectionsRef = useRef<HTMLElement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetch(src)
      .then((r) => r.blob())
      .then((blob) => {
        if (cancelled || !ref.current) return;
        ref.current.innerHTML = "";
        return renderAsync(blob, ref.current, undefined, {
          className: "docx",
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: false,
          breakPages: true,
          experimental: true,
        });
      })
      .then(() => {
        if (cancelled || !ref.current) return;
        const sections = Array.from(ref.current.querySelectorAll<HTMLElement>(".docx-wrapper > section"));
        sectionsRef.current = sections;
        onNumPages?.(Math.max(1, sections.length));
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [src, onNumPages]);

  // Постранично — показываем только активную «страницу» (section), лентой — все.
  useEffect(() => {
    const sections = sectionsRef.current;
    if (!sections.length) return;
    sections.forEach((s, i) => {
      s.style.display = viewMode === "paged" && i !== page - 1 ? "none" : "";
    });
  }, [page, viewMode, loading]);

  return (
    <>
      {loading && <Loader label="Загружаем документ Word…" />}
      {error && <Empty description="Не удалось открыть документ" />}
      <div
        style={{
          transform: `scale(${zoom / 100})`,
          transformOrigin: "top center",
          transition: "transform 0.25s ease",
          display: loading || error ? "none" : "block",
        }}
      >
        <div ref={ref} className="docx-host" />
      </div>
    </>
  );
}

function XlsxView({ src, zoom }: RendererProps) {
  const { token } = antdTheme.useToken();
  const [sheets, setSheets] = useState<SheetGrid[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetch(src)
      .then((r) => r.arrayBuffer())
      .then(async (buf) => {
        const parsed = await loadXlsxSheets(buf);
        if (cancelled) return;
        setSheets(parsed);
        setActive(0);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (loading) return <Loader label="Загружаем таблицу Excel…" />;
  if (error) return <Empty description="Не удалось открыть таблицу" />;

  const sheet = sheets[active];

  return (
    <div style={{ width: "100%" }}>
      {sheets.length > 1 && (
        <div style={{ display: "flex", gap: 4, padding: "8px 12px 0", flexWrap: "wrap" }}>
          {sheets.map((s, i) => (
            <button
              key={s.name}
              onClick={() => setActive(i)}
              className="xlsx-tab"
              style={{
                border: `1px solid ${i === active ? token.colorPrimary : token.colorBorder}`,
                color: i === active ? token.colorPrimary : token.colorTextSecondary,
                background: i === active ? token.colorPrimaryBg : "transparent",
                borderRadius: 6,
                padding: "3px 10px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div
        className="xlsx-host"
        style={{
          transform: `scale(${zoom / 100})`,
          transformOrigin: "top left",
          transition: "transform 0.25s ease",
          padding: 16,
        }}
      >
        {sheet && (
          <div style={{ position: "relative", width: sheet.width }}>
            <table style={{ width: sheet.width, tableLayout: "fixed" }}>
              <colgroup>
                {sheet.cols.map((w, i) => (
                  <col key={i} style={{ width: w }} />
                ))}
              </colgroup>
              <tbody>
                {sheet.rows.map((row, ri) => (
                  <tr key={ri} style={{ height: sheet.rowHeights[ri] }}>
                    {row.cells.map((cell, ci) =>
                      cell ? (
                        <td key={ci} colSpan={cell.colSpan} rowSpan={cell.rowSpan} style={cell.style}>
                          {cell.text}
                        </td>
                      ) : null,
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {sheet.images.map((img, i) => (
              <img
                key={i}
                src={img.src}
                alt=""
                className="xlsx-image"
                style={{
                  position: "absolute",
                  left: img.left,
                  top: img.top,
                  width: img.width,
                  height: img.height,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ImageView({ src, zoom }: RendererProps) {
  return (
    <img
      src={src}
      alt="Оригинал документа"
      style={{
        width: `${zoom}%`,
        maxWidth: "100%",
        display: "block",
        margin: "16px auto",
      }}
    />
  );
}

export default function DocumentRenderer(props: RendererProps) {
  const kind = kindForExt(props.ext);
  switch (kind) {
    case "pdf":
      return <PdfView {...props} />;
    case "docx":
      return <DocxView {...props} />;
    case "xlsx":
      return <XlsxView {...props} />;
    case "image":
      return <ImageView {...props} />;
    default:
      return (
        <div style={{ padding: 48 }}>
          <Empty description="Предпросмотр для этого формата недоступен – скачайте файл" />
        </div>
      );
  }
}
