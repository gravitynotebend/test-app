import { Suspense, lazy, useEffect, useState } from "react";
import { Button, Modal, Segmented, Space, Tag, Tooltip, Typography, Upload, theme as antdTheme } from "antd";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  CloudUploadIcon,
  Download04Icon,
  ScrollVerticalIcon,
  ZoomInAreaIcon,
  ZoomOutAreaIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/common/Icon";
import { FileTypeIcon } from "@/components/common/FileTypeIcon";
import { CircleSpinner } from "@/components/common/Spinner";
import { extFromName, kindForExt, sampleForExt } from "@/components/common/docSamples";
import type { ViewMode } from "@/components/common/DocumentRenderer";

const { Text } = Typography;

// Тяжёлые библиотеки (react-pdf, docx-preview, exceljs) грузятся лениво –
// только при первом открытии документа, не при загрузке приложения.
const DocumentRenderer = lazy(() => import("@/components/common/DocumentRenderer"));

interface UploadedDoc {
  url: string;
  ext: string;
  name: string;
}

interface DocumentViewerProps {
  open: boolean;
  onClose: () => void;
  docName?: string;
  docType?: string;
  docNumber?: string;
  /** Открыть документ сразу на нужной странице (например, по ссылке из ассистента). */
  initialPage?: number;
  /** Режим проверки: пользователь загружает свой файл и смотрит точный рендер. */
  uploadMode?: boolean;
}

export function DocumentViewer({ open, onClose, docName = "", docType, docNumber, initialPage, uploadMode = false }: DocumentViewerProps) {
  const { token } = antdTheme.useToken();
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("paged");
  const [uploaded, setUploaded] = useState<UploadedDoc | null>(null);

  const sampleExt = extFromName(docName) || "pdf";
  const ext = uploaded ? uploaded.ext : sampleExt;
  const name = uploaded ? uploaded.name : docName;
  const src = uploaded ? uploaded.url : uploadMode ? null : sampleForExt(sampleExt);
  const kind = kindForExt(ext);
  // Постранично/лентой переключаем только многостраничные форматы.
  const supportsPages = kind === "pdf" || kind === "docx";

  useEffect(() => {
    if (open) {
      setZoom(100);
      setPage(initialPage && initialPage > 0 ? initialPage : 1);
      setNumPages(1);
      setViewMode("paged");
    }
  }, [open, docName, initialPage]);

  // Очищаем объект-URL загруженного файла при закрытии окна.
  useEffect(() => {
    if (!open && uploaded) {
      URL.revokeObjectURL(uploaded.url);
      setUploaded(null);
    }
  }, [open, uploaded]);

  const acceptFile = (file: File) => {
    setUploaded((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return {
        url: URL.createObjectURL(file),
        ext: (extFromName(file.name) || "").toLowerCase(),
        name: file.name,
      };
    });
    setZoom(100);
    setPage(1);
    setNumPages(1);
    setViewMode("paged");
  };

  const accept = ".pdf,.docx,.doc,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff";

  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={820}
      title={
        <Space size={10} align="center">
          {src || !uploadMode ? <FileTypeIcon ext={ext} size={22} /> : <Icon icon={CloudUploadIcon} size={20} color={token.colorTextSecondary} />}
          <span style={{ fontWeight: 600 }}>
            {uploadMode && !uploaded
              ? "Проверка отображения документа"
              : docType && docNumber
                ? `${docType} ${docNumber}`
                : name}
          </span>
          {src && (
            <Tag bordered={false} style={{ borderRadius: 999, fontSize: 11 }}>
              {ext.toUpperCase()}
            </Tag>
          )}
        </Space>
      }
      footer={null}
      styles={{ body: { padding: 0 } }}
      destroyOnClose
    >
      {/* Toolbar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 16px",
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          background: token.colorFillQuaternary,
        }}
      >
        <Space size={4}>
          <Tooltip title="Уменьшить">
            <Button
              type="text"
              size="small"
              icon={<Icon icon={ZoomOutAreaIcon} size={16} />}
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              disabled={!src || zoom <= 50}
            />
          </Tooltip>
          <Text style={{ fontSize: 12, minWidth: 42, textAlign: "center" }}>{zoom}%</Text>
          <Tooltip title="Увеличить">
            <Button
              type="text"
              size="small"
              icon={<Icon icon={ZoomInAreaIcon} size={16} />}
              onClick={() => setZoom((z) => Math.min(200, z + 25))}
              disabled={!src || zoom >= 200}
            />
          </Tooltip>
        </Space>

        {supportsPages && src && (
          <Space size={10} align="center">
            <Segmented
              size="small"
              value={viewMode}
              onChange={(v) => {
                setViewMode(v as ViewMode);
                setPage(1);
              }}
              options={[
                {
                  value: "paged",
                  label: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <Icon icon={BookOpen01Icon} size={14} /> Страницы
                    </span>
                  ),
                },
                {
                  value: "scroll",
                  label: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <Icon icon={ScrollVerticalIcon} size={14} /> Лента
                    </span>
                  ),
                },
              ]}
            />
            {viewMode === "paged" && numPages > 1 && (
              <Space size={4}>
                <Button
                  type="text"
                  size="small"
                  icon={<Icon icon={ArrowLeft01Icon} size={16} />}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                />
                <Text style={{ fontSize: 12, minWidth: 44, textAlign: "center" }}>
                  {page} / {numPages}
                </Text>
                <Button
                  type="text"
                  size="small"
                  icon={<Icon icon={ArrowRight01Icon} size={16} />}
                  disabled={page >= numPages}
                  onClick={() => setPage((p) => Math.min(numPages, p + 1))}
                />
              </Space>
            )}
          </Space>
        )}

        <Space size={4}>
          {uploadMode && (
            <Upload
              showUploadList={false}
              maxCount={1}
              accept={accept}
              beforeUpload={(file) => {
                acceptFile(file);
                return false;
              }}
            >
              <Button type="text" size="small" icon={<Icon icon={CloudUploadIcon} size={16} />}>
                {uploaded ? "Другой файл" : "Загрузить"}
              </Button>
            </Upload>
          )}
          {src && (
            <a href={src} download={name}>
              <Button type="text" size="small" icon={<Icon icon={Download04Icon} size={16} />}>
                Скачать
              </Button>
            </a>
          )}
        </Space>
      </div>

      {/* Document area */}
      <div
        style={{
          height: 560,
          overflow: "auto",
          display: "flex",
          alignItems: src ? "flex-start" : "center",
          justifyContent: "center",
          background: token.colorBgLayout,
          padding: kind === "image" && src ? 0 : 16,
        }}
      >
        {src ? (
          <Suspense
            fallback={
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, paddingTop: 80 }}>
                <CircleSpinner size={36} />
                <Text type="secondary" style={{ fontSize: 13 }}>Готовим просмотрщик…</Text>
              </div>
            }
          >
            <DocumentRenderer src={src} ext={ext} zoom={zoom} page={page} viewMode={viewMode} onNumPages={setNumPages} />
          </Suspense>
        ) : uploadMode ? (
          <Upload.Dragger
            showUploadList={false}
            maxCount={1}
            accept={accept}
            beforeUpload={(file) => {
              acceptFile(file);
              return false;
            }}
            style={{
              width: "100%",
              maxWidth: 460,
              background: token.colorBgContainer,
              borderRadius: 14,
              padding: "28px 20px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  display: "grid",
                  placeItems: "center",
                  background: token.colorFillTertiary,
                }}
              >
                <Icon icon={CloudUploadIcon} size={26} color={token.colorTextSecondary} />
              </div>
              <Text style={{ fontSize: 14, fontWeight: 600 }}>Перетащите документ сюда или выберите файл</Text>
              <Text type="secondary" style={{ fontSize: 12, textAlign: "center" }}>
                Файл рендерится точь-в-точь теми же движками, что и оригиналы.
                <br />
                Ничего не загружается на сервер – проверка идёт прямо в браузере.
              </Text>
              <Tag bordered={false} style={{ borderRadius: 999, fontSize: 11, marginTop: 4 }}>
                PDF · Word (.docx) · Excel (.xlsx, .csv) · изображения
              </Tag>
            </div>
          </Upload.Dragger>
        ) : (
          <div style={{ paddingTop: 80 }}>
            <Text type="secondary">Предпросмотр для формата .{ext} недоступен</Text>
          </div>
        )}
      </div>
    </Modal>
  );
}
