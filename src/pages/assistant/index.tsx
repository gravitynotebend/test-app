import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Button,
  Card,
  Drawer,
  Empty,
  Input,
  Space,
  Tag,
  Tooltip,
  Typography,
  theme as antdTheme,
} from "antd";
import type { InputRef } from "antd";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight01Icon,
  Attachment01Icon,
  BubbleChatIcon,
  Building03Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  InformationCircleIcon,
  Mail01Icon,
  RefreshIcon,
  Search01Icon,
  SentIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/common/Icon";
import { FileTypeIcon } from "@/components/common/FileTypeIcon";
import { DocumentViewer } from "@/components/common/DocumentViewer";
import { AnimatedPage } from "@/components/common/AnimatedPage";
import { PageHeader } from "@/components/common/PageHeader";
import { useInstitution } from "@/contexts/InstitutionContext";
import { useAccent, tint } from "@/theme";
import { INITIAL_MESSAGE, respondTo } from "./scenario";
import type { AssistantTurn, Block, DocRef, Suggestion } from "./scenario";

const { Text } = Typography;

function useLayoutMode() {
  const ctx = useOutletContext<{ layoutMode: "header" | "sidebar-left" }>();
  return ctx?.layoutMode ?? "header";
}

type ChatMessage =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; turn: AssistantTurn }
  | { id: number; role: "context"; text: string };

type HistoryItem = { id: string; title: string; snippet: string; time: string };

export function AssistantPage() {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const layoutMode = useLayoutMode();
  const { institutions, selectedId, selected } = useInstitution();

  const idRef = useRef(1);
  const nextId = () => ++idRef.current;

  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, role: "assistant", turn: INITIAL_MESSAGE },
  ]);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [pending, setPending] = useState<AssistantTurn | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [viewerDoc, setViewerDoc] = useState<DocRef | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [focusSearch, setFocusSearch] = useState(false);
  const historyInputRef = useRef<InputRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, pending, stageIdx]);

  const contextLabel =
    selectedId === "all" ? `Все учреждения (${institutions.length})` : selected?.shortName ?? "Учреждение";

  // При смене учреждения ассистент подхватывает новый контекст и сообщает об этом.
  const prevSelectedId = useRef(selectedId);
  useEffect(() => {
    if (prevSelectedId.current === selectedId) return;
    prevSelectedId.current = selectedId;
    const text =
      selectedId === "all"
        ? `Контекст: все учреждения (${institutions.length}). Работаю по сводным данным — уточните учреждение, если нужно сфокусироваться.`
        : `Контекст обновлён: ${selected?.name ?? selected?.shortName ?? "учреждение"}. Проверки, поиск и сверки выполняю в периметре этого учреждения.`;
    setMessages((prev) => [...prev, { id: nextId(), role: "context", text }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || pending) return;
      const turn = respondTo(text);
      setMessages((prev) => [...prev, { id: nextId(), role: "user", text }]);
      setInput("");
      setPending(turn);
      setStageIdx(0);

      clearTimers();
      const stages = turn.stages ?? [];
      const step = 1150;
      if (stages.length) {
        stages.forEach((_, i) => {
          timersRef.current.push(window.setTimeout(() => setStageIdx(i), i * step));
        });
        timersRef.current.push(
          window.setTimeout(() => {
            setMessages((prev) => [...prev, { id: nextId(), role: "assistant", turn }]);
            setPending(null);
          }, stages.length * step + 360),
        );
      } else {
        timersRef.current.push(
          window.setTimeout(() => {
            setMessages((prev) => [...prev, { id: nextId(), role: "assistant", turn }]);
            setPending(null);
          }, 1150),
        );
      }
    },
    [pending],
  );

  const handleSend = () => {
    const text = input.trim() || (attachments.length ? "проверь приложенные документы" : "");
    if (!text || pending) return;
    setAttachments([]);
    send(text);
  };

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length) setAttachments((prev) => [...prev, ...Array.from(files)]);
    e.target.value = "";
  };

  const resetChat = () => {
    clearTimers();
    setPending(null);
    setStageIdx(0);
    setAttachments([]);
    idRef.current = 1;
    setMessages([{ id: 1, role: "assistant", turn: INITIAL_MESSAGE }]);
  };

  const openDoc = (ref: DocRef) => setViewerDoc(ref);
  const openHistory = (focus: boolean) => {
    setFocusSearch(focus);
    setHistoryOpen(true);
  };

  const demoHistory = useMemo<HistoryItem[]>(
    () => [
      { id: "h1", title: "Проверка документов за май", snippet: "3 документа требуют внимания: КПП, подпись, КОСГУ.", time: "Сегодня, 10:24" },
      { id: "h2", title: "Поиск счёта от «КанцТорг»", snippet: "Найдены счёт и акт сверки, открыты по ссылке.", time: "Вчера, 16:08" },
      { id: "h3", title: "Письмо в Роспотребнадзор", snippet: "Подготовлен и отправлен ответ вх-0410.", time: "Вчера, 12:41" },
      { id: "h4", title: "Сверка КОСГУ по бахилам", snippet: "Применён код 346, обновлено 12 строк реестра.", time: "16 июня, 09:30" },
      { id: "h5", title: "Пояснительная по ГСМ", snippet: "Превышение лимита +9,3%, записка сформирована.", time: "15 июня, 14:12" },
    ],
    [],
  );
  const filteredHistory = demoHistory.filter((h) => {
    const q = historyQuery.trim().toLowerCase();
    return !q || `${h.title} ${h.snippet}`.toLowerCase().includes(q);
  });

  const chatHeight = layoutMode === "header" ? "calc(100vh - 192px)" : "calc(100vh - 126px)";

  return (
    <AnimatedPage>
      {layoutMode === "header" && (
        <PageHeader
          icon={BubbleChatIcon}
          color={token.colorPrimary}
          title="Ассистент"
          subtitle="AI-помощник бухгалтера: проверка, поиск, письма и сверка"
          extra={
            <Space size={8}>
              <ContextTag token={token} label={contextLabel} />
              <Tooltip title="Очистить диалог">
                <Button icon={<Icon icon={RefreshIcon} size={15} />} onClick={resetChat}>
                  Новый диалог
                </Button>
              </Tooltip>
            </Space>
          }
        />
      )}

      <Card
        className="surface-card"
        styles={{ body: { padding: 0, display: "flex", flexDirection: "column", height: chatHeight } }}
        style={{ minHeight: 460, overflow: "hidden" }}
      >
        {/* Панель контекста и истории — когда заголовок скрыт (режим сайдбара) */}
        {layoutMode !== "header" && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              padding: "10px 16px",
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <ContextTag token={token} label={contextLabel} />
            <Space size={6}>
              <Button size="small" icon={<Icon icon={Clock01Icon} size={15} />} onClick={() => openHistory(false)}>
                История
              </Button>
              <Button size="small" icon={<Icon icon={Search01Icon} size={15} />} onClick={() => openHistory(true)}>
                Поиск по истории
              </Button>
            </Space>
          </div>
        )}

        {/* Лента сообщений */}
        <div ref={scrollRef} className="chat-scroll" style={{ flex: 1, overflowY: "auto", padding: "22px 20px" }}>
          <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
            {messages.map((m) =>
              m.role === "user" ? (
                <UserBubble key={m.id} text={m.text} accentColor={token.colorPrimary} />
              ) : m.role === "context" ? (
                <ContextNotice key={m.id} text={m.text} token={token} />
              ) : (
                <AssistantBubble
                  key={m.id}
                  turn={m.turn}
                  token={token}
                  accent={accent}
                  onSuggestion={send}
                  onOpenDoc={openDoc}
                />
              ),
            )}

            <AnimatePresence>
              {pending && (
                <Thinking
                  key="thinking"
                  stages={pending.stages}
                  stageIdx={stageIdx}
                  avatarState={pending.mood === "search" ? "search" : "thinking"}
                  token={token}
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Поле ввода */}
        <div
          style={{
            borderTop: `1px solid ${token.colorBorderSecondary}`,
            padding: "12px 16px 14px",
            background: token.colorBgContainer,
          }}
        >
          <div style={{ maxWidth: 820, margin: "0 auto" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                border: `1px solid ${token.colorBorder}`,
                borderRadius: 16,
                padding: "6px 6px 6px 6px",
                background: token.colorBgElevated,
              }}
            >
              {attachments.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "4px 6px 2px" }}>
                  <AnimatePresence initial={false}>
                    {attachments.map((f, i) => (
                      <AttachChip
                        key={`${f.name}-${i}`}
                        file={f}
                        token={token}
                        onRemove={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
                <input ref={fileInputRef} type="file" multiple style={{ display: "none" }} onChange={onPickFiles} />
                <Tooltip title="Прикрепить документ">
                  <Button
                    type="text"
                    shape="circle"
                    onClick={() => fileInputRef.current?.click()}
                    icon={<Icon icon={Attachment01Icon} size={18} color={token.colorTextTertiary} />}
                    style={{ flex: "none" }}
                  />
                </Tooltip>
                <Input.TextArea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onPressEnter={(e) => {
                    if (!e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Опишите задачу: «проверь документы за май», «найди счёт от КанцТорг», «сформируй ответ Роспотребнадзору»…"
                  autoSize={{ minRows: 1, maxRows: 5 }}
                  variant="borderless"
                  style={{ resize: "none", paddingTop: 7, paddingBottom: 7, fontSize: 14 }}
                />
                <Button
                  type="primary"
                  shape="circle"
                  size="large"
                  disabled={(!input.trim() && attachments.length === 0) || !!pending}
                  onClick={handleSend}
                  icon={<Icon icon={SentIcon} size={18} color="#fff" />}
                  style={{ flex: "none" }}
                />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 8 }}>
              <Icon icon={InformationCircleIcon} size={13} color={token.colorTextTertiary} />
              <Text style={{ fontSize: 11.5, color: token.colorTextTertiary, textAlign: "center" }}>
                ИИ может ошибаться — перепроверяйте важную информацию.
              </Text>
            </div>
          </div>
        </div>
      </Card>

      <Drawer
        title="История диалогов"
        placement="right"
        width={368}
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        afterOpenChange={(o) => {
          if (o && focusSearch) {
            historyInputRef.current?.focus();
            setFocusSearch(false);
          }
        }}
      >
        <Input
          ref={historyInputRef}
          allowClear
          prefix={<Icon icon={Search01Icon} size={15} color={token.colorTextTertiary} />}
          placeholder="Поиск по истории…"
          value={historyQuery}
          onChange={(e) => setHistoryQuery(e.target.value)}
          style={{ marginBottom: 14 }}
        />
        {filteredHistory.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Ничего не найдено" />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filteredHistory.map((h) => (
              <motion.button
                key={h.id}
                type="button"
                className="opt-card"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setHistoryOpen(false)}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  border: `1px solid ${token.colorBorderSecondary}`,
                  background: token.colorBgContainer,
                  borderRadius: 12,
                  padding: "10px 12px",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: token.colorText }}>{h.title}</span>
                  <span style={{ fontSize: 11, color: token.colorTextTertiary, flex: "none" }}>{h.time}</span>
                </div>
                <div style={{ fontSize: 12.5, color: token.colorTextSecondary, marginTop: 3, lineHeight: 1.45 }}>
                  {h.snippet}
                </div>
              </motion.button>
            ))}
          </div>
        )}
      </Drawer>

      <DocumentViewer
        open={!!viewerDoc}
        onClose={() => setViewerDoc(null)}
        docName={viewerDoc ? `${viewerDoc.name}.${viewerDoc.ext}` : ""}
        initialPage={viewerDoc?.page}
      />
    </AnimatedPage>
  );
}

type AccentPalette = ReturnType<typeof useAccent>;
type Token = ReturnType<typeof antdTheme.useToken>["token"];

function ContextTag({ token, label }: { token: Token; label: string }) {
  return (
    <Tag
      bordered={false}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        borderRadius: 999,
        margin: 0,
        color: token.colorPrimary,
        background: tint(token.colorPrimary, 0.1),
        fontWeight: 600,
        fontSize: 12.5,
        paddingInline: 11,
        paddingBlock: 3,
      }}
    >
      <Icon icon={Building03Icon} size={13} color={token.colorPrimary} />
      {label}
    </Tag>
  );
}

function ContextNotice({ text, token }: { text: string; token: Token }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: "flex", justifyContent: "flex-start", padding: "4px 2px" }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "flex-start",
          gap: 8,
          maxWidth: "100%",
          color: token.colorPrimary,
          fontSize: 12.5,
          lineHeight: 1.5,
          fontWeight: 500,
          textAlign: "left",
        }}
      >
        <Icon icon={Building03Icon} size={16} color={token.colorPrimary} style={{ flex: "none", marginTop: 1.5 }} />
        <span>{text}</span>
      </div>
    </motion.div>
  );
}

function UserBubble({ text, accentColor }: { text: string; accentColor: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: "flex", justifyContent: "flex-end" }}
    >
      <div
        style={{
          maxWidth: "78%",
          background: accentColor,
          color: "#fff",
          padding: "10px 14px",
          borderRadius: "16px 16px 4px 16px",
          fontSize: 14,
          lineHeight: 1.5,
          whiteSpace: "pre-wrap",
          boxShadow: "0 1px 2px rgba(15,23,42,0.12)",
        }}
      >
        {text}
      </div>
    </motion.div>
  );
}

function AssistantBubble({
  turn,
  token,
  accent,
  onSuggestion,
  onOpenDoc,
}: {
  turn: AssistantTurn;
  token: Token;
  accent: AccentPalette;
  onSuggestion: (q: string) => void;
  onOpenDoc: (ref: DocRef) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
    >
      <AiAvatar state="idle" color={token.colorPrimary} />
      <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 10, maxWidth: "calc(100% - 58px)" }}>
        {turn.blocks.map((b, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1], delay: Math.min(i * 0.07, 0.42) }}
          >
            <BlockView block={b} token={token} accent={accent} onSuggestion={onSuggestion} onOpenDoc={onOpenDoc} />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

type AvatarState = "idle" | "thinking" | "search";

/**
 * Кастомный живой аватар ассистента.
 * Спокойный (idle) — приятная улыбка, которая моргает и мягко «дышит» ртом.
 * При поиске трансформируется в лупу, при размышлении — во вращающийся лоадер.
 * Переходы между состояниями плавные и непрерывные.
 */
function AiAvatar({ state = "idle", size = 46, color }: { state?: AvatarState; size?: number; color: string }) {
  return (
    <motion.div
      aria-hidden
      animate={{ scale: [1, 1.06, 1] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
      style={{ width: size, height: size, flex: "none", display: "grid", placeItems: "center" }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {state === "search" ? (
          <FaceSearch key="search" size={size} color={color} />
        ) : state === "thinking" ? (
          <FaceThinking key="thinking" size={size} color={color} />
        ) : (
          <FaceIdle key="idle" size={size} color={color} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const faceEnter = {
  initial: { scale: 0.4, opacity: 0, rotate: -22 },
  animate: { scale: 1, opacity: 1, rotate: 0 },
  exit: { scale: 0.4, opacity: 0, rotate: 22 },
  transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
};

function FaceIdle({ size, color }: { size: number; color: string }) {
  return (
    <motion.svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...faceEnter}>
      <motion.g
        animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
        transition={{ duration: 4.6, times: [0, 0.82, 0.87, 0.92, 1], repeat: Infinity, repeatDelay: 0.4, ease: "easeInOut" }}
        style={{ transformOrigin: "12px 9.6px", transformBox: "view-box" }}
      >
        <circle cx="8.4" cy="9.6" r="1.55" fill={color} />
        <circle cx="15.6" cy="9.6" r="1.55" fill={color} />
      </motion.g>
      <motion.g
        animate={{ scaleY: [1, 1.3, 0.92, 1] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: "12px 14.4px", transformBox: "view-box" }}
      >
        <path d="M7.4 13.8 Q12 18.4 16.6 13.8" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
      </motion.g>
    </motion.svg>
  );
}

function FaceThinking({ size, color }: { size: number; color: string }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.4, opacity: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
    >
      <circle cx="12" cy="12" r="8.2" stroke={color} strokeWidth="2.2" fill="none" opacity="0.18" />
      <motion.g
        animate={{ rotate: 360 }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
        style={{ transformOrigin: "12px 12px", transformBox: "view-box" }}
      >
        <path d="M12 3.8 A8.2 8.2 0 0 1 20.2 12" stroke={color} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </motion.g>
    </motion.svg>
  );
}

function FaceSearch({ size, color }: { size: number; color: string }) {
  return (
    <motion.svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...faceEnter}>
      <motion.g
        animate={{ x: [0, 2.8, 0, -2.8, 0], y: [0, -2.2, 0, 2.2, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <circle cx="10.2" cy="10.2" r="5.5" stroke={color} strokeWidth="2.1" fill="none" />
        <line x1="14.3" y1="14.3" x2="19" y2="19" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      </motion.g>
    </motion.svg>
  );
}

function bubbleStyle(token: Token): React.CSSProperties {
  return {
    background: token.colorBgElevated,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: "4px 16px 16px 16px",
    padding: "12px 14px",
    fontSize: 14,
    lineHeight: 1.55,
  };
}

function BlockView({
  block,
  token,
  accent,
  onSuggestion,
  onOpenDoc,
}: {
  block: Block;
  token: Token;
  accent: AccentPalette;
  onSuggestion: (q: string) => void;
  onOpenDoc: (ref: DocRef) => void;
}) {
  switch (block.kind) {
    case "text":
      return <div style={{ ...bubbleStyle(token), whiteSpace: "pre-wrap" }}>{block.text}</div>;

    case "refs":
      return (
        <div style={bubbleStyle(token)}>
          {block.title && (
            <Text type="secondary" style={{ fontSize: 12, display: "block", marginBottom: 8 }}>
              {block.title}
            </Text>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {block.items.map((ref, i) => (
              <DocChip key={i} doc={ref} token={token} accent={accent} onOpen={onOpenDoc} />
            ))}
          </div>
        </div>
      );

    case "checklist":
      return (
        <div style={bubbleStyle(token)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {block.items.map((it, i) => {
              const c =
                it.tone === "warn" ? accent.amber : it.tone === "ok" ? accent.green : token.colorPrimary;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: i * 0.08 }}
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <div style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 999,
                        background: c,
                        flex: "none",
                        marginTop: 7,
                        boxShadow: `0 0 0 3px ${tint(c, 0.16)}`,
                      }}
                    />
                    <span style={{ fontSize: 13.5, lineHeight: 1.5 }}>{it.text}</span>
                  </div>
                  {it.ref && (
                    <div style={{ paddingLeft: 16 }}>
                      <DocChip doc={it.ref} token={token} accent={accent} onOpen={onOpenDoc} compact />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      );

    case "diff":
      return (
        <div style={bubbleStyle(token)}>
          <Text strong style={{ fontSize: 13, display: "block", marginBottom: 10 }}>
            {block.title}
          </Text>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {block.rows.map((r, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1], delay: i * 0.08 }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                  padding: "8px 10px",
                  borderRadius: 10,
                  background: token.colorFillQuaternary,
                }}
              >
                <Text style={{ fontSize: 12.5, color: token.colorTextSecondary, minWidth: 130 }}>{r.label}</Text>
                <span
                  style={{
                    fontSize: 12.5,
                    color: token.colorTextTertiary,
                    textDecoration: "line-through",
                    textDecorationColor: token.colorTextQuaternary,
                  }}
                >
                  {r.before}
                </span>
                <Icon icon={ArrowRight01Icon} size={14} color={token.colorTextTertiary} />
                <span style={{ fontSize: 13, fontWeight: 600, color: accent.green }}>{r.after}</span>
              </motion.div>
            ))}
          </div>
        </div>
      );

    case "letter":
      return (
        <div style={bubbleStyle(token)}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
              paddingBottom: 10,
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <div
              className="tile-icon"
              style={{ width: 30, height: 30, borderRadius: 9, background: tint(token.colorPrimary, 0.12) }}
            >
              <Icon icon={Mail01Icon} size={16} color={token.colorPrimary} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{block.subject}</div>
              <Text type="secondary" style={{ fontSize: 11.5 }}>
                Кому: {block.to}
              </Text>
            </div>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap", color: token.colorTextSecondary }}>
            {block.body}
          </div>
        </div>
      );

    case "options": {
      const single = block.items.length === 1;
      return (
        <div style={bubbleStyle(token)}>
          {block.prompt && (
            <Text style={{ fontSize: 13.5, fontWeight: 500, display: "block", marginBottom: 10 }}>{block.prompt}</Text>
          )}
          {single ? (
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} style={{ display: "inline-block" }}>
              <Button
                type="primary"
                icon={<Icon icon={SentIcon} size={15} color="#fff" />}
                onClick={() => onSuggestion(block.items[0].query)}
              >
                {block.items[0].label}
              </Button>
            </motion.div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {block.items.map((s, i) => (
                <OptionButton key={i} index={i} suggestion={s} token={token} onClick={onSuggestion} />
              ))}
            </div>
          )}
        </div>
      );
    }

    case "confirm":
      return (
        <div style={bubbleStyle(token)}>
          <Space direction="vertical" size={8} style={{ width: "100%" }}>
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.99 }} style={{ display: "inline-block" }}>
              <Button
                type="primary"
                icon={<Icon icon={CheckmarkCircle02Icon} size={16} color="#fff" />}
                onClick={() => onSuggestion(block.query)}
              >
                {block.label}
              </Button>
            </motion.div>
            {block.note && (
              <Text type="secondary" style={{ fontSize: 11.5 }}>
                {block.note}
              </Text>
            )}
          </Space>
        </div>
      );

    case "success":
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          style={{
            ...bubbleStyle(token),
            background: tint(accent.green, 0.08),
            borderColor: tint(accent.green, 0.3),
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <motion.span
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 480, damping: 16, delay: 0.06 }}
              style={{ display: "inline-flex", flex: "none", marginTop: 1 }}
            >
              <Icon icon={CheckmarkCircle02Icon} size={20} color={accent.green} />
            </motion.span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{block.title}</div>
              {block.text && (
                <Text type="secondary" style={{ fontSize: 12.5, display: "block", marginTop: 3, lineHeight: 1.5 }}>
                  {block.text}
                </Text>
              )}
            </div>
          </div>
        </motion.div>
      );

    case "followups":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {block.items.map((s, i) => (
            <FollowupChip key={i} suggestion={s} token={token} onClick={onSuggestion} />
          ))}
        </div>
      );

    default:
      return null;
  }
}

function DocChip({
  doc,
  token,
  accent,
  onOpen,
  compact = false,
}: {
  doc: DocRef;
  token: Token;
  accent: AccentPalette;
  onOpen: (ref: DocRef) => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      className="doc-chip"
      onClick={() => onOpen(doc)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        width: compact ? "auto" : "100%",
        padding: compact ? "5px 10px 5px 8px" : "8px 12px",
        borderRadius: 10,
        border: `1px solid ${token.colorBorderSecondary}`,
        background: token.colorBgContainer,
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <FileTypeIcon ext={doc.ext} size={compact ? 18 : 26} />
      <span style={{ minWidth: 0, flex: 1 }}>
        <span
          style={{
            display: "block",
            fontSize: compact ? 12.5 : 13,
            fontWeight: 600,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            color: token.colorText,
          }}
        >
          {doc.name}
        </span>
        {doc.hint && (
          <span style={{ display: "block", fontSize: 11, color: token.colorTextTertiary, marginTop: 1 }}>
            {doc.hint}
          </span>
        )}
      </span>
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontSize: 11.5,
          fontWeight: 600,
          color: accent.blue,
          flex: "none",
        }}
      >
        Открыть
        <Icon icon={ArrowRight01Icon} size={14} color={accent.blue} />
      </span>
    </button>
  );
}

function OptionButton({
  suggestion,
  token,
  index,
  onClick,
}: {
  suggestion: Suggestion;
  token: Token;
  index: number;
  onClick: (q: string) => void;
}) {
  return (
    <motion.button
      type="button"
      className="opt-card"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.99 }}
      onClick={() => onClick(suggestion.query)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 11,
        width: "100%",
        textAlign: "left",
        padding: "10px 12px",
        borderRadius: 12,
        border: `1px solid ${token.colorBorderSecondary}`,
        background: token.colorBgContainer,
        cursor: "pointer",
      }}
    >
      <span
        style={{
          width: 26,
          height: 26,
          borderRadius: 8,
          flex: "none",
          display: "grid",
          placeItems: "center",
          background: tint(token.colorPrimary, 0.1),
          color: token.colorPrimary,
          fontWeight: 700,
          fontSize: 12.5,
        }}
      >
        {index + 1}
      </span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, fontWeight: 500, color: token.colorText }}>
        {suggestion.label}
      </span>
      <Icon icon={ArrowRight01Icon} size={16} color={token.colorTextTertiary} />
    </motion.button>
  );
}

function FollowupChip({
  suggestion,
  token,
  onClick,
}: {
  suggestion: Suggestion;
  token: Token;
  onClick: (q: string) => void;
}) {
  return (
    <motion.button
      type="button"
      className="doc-chip"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onClick(suggestion.query)}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        borderRadius: 999,
        border: `1px solid ${token.colorBorderSecondary}`,
        background: token.colorBgContainer,
        cursor: "pointer",
        fontSize: 12.5,
        fontWeight: 500,
        color: token.colorTextSecondary,
      }}
    >
      <Icon icon={SparklesIcon} size={13} color={token.colorPrimary} />
      {suggestion.label}
    </motion.button>
  );
}

function AttachChip({ file, token, onRemove }: { file: File; token: Token; onRemove: () => void }) {
  const ext = file.name.includes(".") ? file.name.split(".").pop() ?? "" : "";
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        padding: "4px 6px 4px 8px",
        borderRadius: 9,
        border: `1px solid ${token.colorBorderSecondary}`,
        background: token.colorFillQuaternary,
        maxWidth: 230,
      }}
    >
      <FileTypeIcon ext={ext} size={16} />
      <span
        style={{
          fontSize: 12,
          color: token.colorText,
          maxWidth: 130,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {file.name}
      </span>
      <span style={{ fontSize: 10.5, color: token.colorTextTertiary }}>{formatSize(file.size)}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Убрать файл"
        style={{
          display: "inline-flex",
          alignItems: "center",
          border: "none",
          background: "transparent",
          cursor: "pointer",
          padding: 2,
          color: token.colorTextTertiary,
        }}
      >
        <Icon icon={Cancel01Icon} size={13} />
      </button>
    </motion.span>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function Thinking({
  stages,
  stageIdx,
  avatarState,
  token,
}: {
  stages?: string[];
  stageIdx: number;
  avatarState: AvatarState;
  token: Token;
}) {
  const label = stages && stages.length ? stages[Math.min(stageIdx, stages.length - 1)] : null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ display: "flex", gap: 12, alignItems: "center" }}
    >
      <AiAvatar state={avatarState} color={token.colorPrimary} />
      <div
        style={{
          ...bubbleStyle(token),
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 14px",
        }}
      >
        <span className="typing-dots" aria-hidden>
          <span />
          <span />
          <span />
        </span>
        {label && (
          <AnimatePresence mode="wait">
            <motion.span
              key={label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              style={{ fontSize: 13, color: token.colorTextSecondary }}
            >
              {label}
            </motion.span>
          </AnimatePresence>
        )}
      </div>
    </motion.div>
  );
}
