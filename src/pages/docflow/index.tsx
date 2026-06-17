import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useList, useUpdate } from "@refinedev/core";
import {
  Button,
  Card,
  Col,
  Drawer,
  Empty,
  Row,
  Segmented,
  Space,
  Steps,
  Table,
  Tag,
  Typography,
  message,
  theme as antdTheme,
} from "antd";
import { AnimatePresence, motion } from "framer-motion";
import {
  AiMagicIcon,
  AiSearchIcon,
  Building03Icon,
  DocumentValidationIcon,
  FileSearchIcon,
  InformationCircleIcon,
  Mail01Icon,
  MailOpenIcon,
  MailSend01Icon,
  PencilEdit01Icon,
  SparklesIcon,
  Tick02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/common/Icon";
import { AnimatedPage } from "@/components/common/AnimatedPage";
import { PageHeader } from "@/components/common/PageHeader";
import { SummaryBar } from "@/components/common/SummaryBar";
import { CircleSpinner } from "@/components/common/Spinner";
import { useInstitution } from "@/contexts/InstitutionContext";
import { useAccent } from "@/theme";
import { institutions } from "@/mock/data";
import { fmtDate } from "@/utils/date";
import type { Letter, LetterStatus } from "@/types";

const { Text } = Typography;

// Редактор писем грузится лениво – движок TipTap не попадает в стартовый бандл.
const RichTextEditor = lazy(() => import("@/components/common/RichTextEditor"));

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Простой текст черновика → HTML-абзацы для редактора. */
function textToHtml(text: string): string {
  if (!text.trim()) return "";
  return text
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

type AiStage = { icon: IconSvgElement; text: string };

// Этапы «работы ИИ» при формировании черновика (хардкод-демонстрация процесса).
const AI_STAGES: AiStage[] = [
  { icon: FileSearchIcon, text: "Анализирую суть обращения" },
  { icon: AiSearchIcon, text: "Подбираю шаблон и похожие ответы" },
  { icon: AiMagicIcon, text: "Формирую черновик ответа" },
  { icon: DocumentValidationIcon, text: "Проверяю реквизиты и формулировки" },
];

function useLayoutMode() {
  const ctx = useOutletContext<{ layoutMode: "header" | "sidebar-left" }>();
  return ctx?.layoutMode ?? "header";
}

const statusMeta: Record<LetterStatus, { color: string; label: string; step: number }> = {
  new: { color: "blue", label: "Новое", step: 0 },
  routed: { color: "geekblue", label: "Назначен исполнитель", step: 1 },
  drafted: { color: "purple", label: "Черновик ответа", step: 2 },
  sent: { color: "green", label: "Ответ отправлен", step: 3 },
};

const urgencyColor: Record<Letter["urgency"], string> = {
  Обычная: "default",
  Срочная: "orange",
  "Очень срочная": "red",
};

export function DocflowPage() {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const layoutMode = useLayoutMode();
  const { selectedId } = useInstitution();
  const [statusFilter, setStatusFilter] = useState<LetterStatus | "all">("all");
  const [active, setActive] = useState<Letter | null>(null);
  const [draft, setDraft] = useState("");
  const [generating, setGenerating] = useState(false);
  const [aiStage, setAiStage] = useState(-1);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const filters = useMemo(() => {
    const f: any[] = [];
    if (selectedId !== "all") f.push({ field: "institutionId", operator: "eq", value: selectedId });
    if (statusFilter !== "all") f.push({ field: "status", operator: "eq", value: statusFilter });
    return f;
  }, [selectedId, statusFilter]);

  const { data, isLoading, refetch } = useList<Letter>({
    resource: "letters",
    filters,
    pagination: { mode: "off" },
    sorters: [{ field: "date", order: "desc" }],
  });

  const { mutate, isLoading: isSaving } = useUpdate();
  const rows = data?.data ?? [];

  const senderFilters = useMemo(
    () => [...new Set(rows.map((r) => r.sender))].map((s) => ({ text: s, value: s })),
    [rows],
  );

  const open = (l: Letter) => {
    clearTimers();
    setGenerating(false);
    setAiStage(-1);
    setActive(l);
    setDraft(
      l.status === "drafted" || l.status === "sent"
        ? l.draftHtml ?? textToHtml(l.draft)
        : "",
    );
  };

  const close = () => {
    clearTimers();
    setGenerating(false);
    setAiStage(-1);
    setActive(null);
  };

  // Сохраняем новый статус (и при необходимости содержимое ответа) в источник данных.
  const persist = (l: Letter, status: LetterStatus, extra?: Partial<Letter>) => {
    mutate(
      { resource: "letters", id: l.id, values: { status, ...extra }, successNotification: false, errorNotification: false },
      { onSuccess: () => refetch() },
    );
  };

  const handleRoute = () => {
    if (!active) return;
    persist(active, "routed");
    setActive({ ...active, status: "routed" });
    message.success(`Письмо ${active.number} передано исполнителю – ${active.assignee}`);
  };

  // Печатает черновик в редактор по словам – эффект «ИИ пишет ответ».
  const typeDraft = (letter: Letter) => {
    const tokens = letter.draft.split(/(\s+)/);
    let i = 0;
    const step = () => {
      i += 4;
      setDraft(textToHtml(tokens.slice(0, i).join("")));
      if (i < tokens.length) {
        timersRef.current.push(window.setTimeout(step, 55));
      } else {
        const html = textToHtml(letter.draft);
        setDraft(html);
        setGenerating(false);
        setAiStage(-1);
        persist(letter, "drafted", { draftHtml: html });
        setActive((prev) =>
          prev && prev.id === letter.id ? { ...prev, status: "drafted", draftHtml: html } : prev,
        );
        message.success("Черновик ответа сформирован – проверьте и отправьте");
      }
    };
    step();
  };

  const handleGenerate = () => {
    if (!active) return;
    const letter = active;
    clearTimers();
    setDraft("");
    setGenerating(true);
    setAiStage(0);
    const stageMs = 750;
    AI_STAGES.forEach((_, idx) => {
      if (idx === 0) return;
      timersRef.current.push(window.setTimeout(() => setAiStage(idx), stageMs * idx));
    });
    timersRef.current.push(window.setTimeout(() => typeDraft(letter), stageMs * AI_STAGES.length));
  };

  const handleSend = () => {
    if (!active) return;
    persist(active, "sent", { draftHtml: draft });
    setActive({ ...active, status: "sent", draftHtml: draft });
    message.success(`Ответ на ${active.number} отправлен и зафиксирован в журнале`);
  };

  const instName = (id: number) => institutions.find((i) => i.id === id)?.shortName ?? "–";
  const newCount = rows.filter((r) => r.status === "new").length;
  const routedCount = rows.filter((r) => r.status === "routed" || r.status === "drafted").length;
  const sentCount = rows.filter((r) => r.status === "sent").length;

  const summaryStats = [
    { label: "Новых писем", value: newCount },
    { label: "В работе", value: routedCount },
    { label: "Отправлено", value: sentCount },
  ];

  return (
    <AnimatedPage>
      <AnimatePresence mode="wait">
        {layoutMode === "header" ? (
          <motion.div
            key="header-header"
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <PageHeader
              icon={Mail01Icon}
              color={accent.violet}
              title="Документооборот органов власти"
              subtitle="Письмо → тема и срочность → отдел и исполнитель → готовый черновик ответа."
              extra={<SummaryBar stats={summaryStats} />}
            />
          </motion.div>
        ) : (
          <motion.div
            key="header-sidebar"
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{ marginBottom: 16 }}
          >
            <SummaryBar stats={summaryStats} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}>
        <Card className="surface-card" styles={{ body: { padding: 0 } }}>
          <div style={{ padding: 14 }}>
            <Segmented
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as LetterStatus | "all")}
            options={[
              { label: "Все", value: "all" },
              { label: "Новые", value: "new" },
              { label: "В работе", value: "routed" },
              { label: "Черновик", value: "drafted" },
              { label: "Отправлено", value: "sent" },
            ]}
          />
        </div>
        <Table<Letter>
          rowKey="id"
          loading={isLoading}
          dataSource={rows}
          pagination={false}
          className="compact-table"
          locale={{ emptyText: <Empty description="Нет писем по выбранному фильтру" /> }}
          onRow={(l) => ({ onClick: () => open(l), style: { cursor: "pointer" } })}
          columns={[
            {
              title: "Номер",
              dataIndex: "number",
              width: 120,
              sorter: (a, b) => a.number.localeCompare(b.number),
              render: (v: string) => <Text style={{ fontSize: 13, fontWeight: 500 }}>{v}</Text>,
            },
            {
              title: "Отправитель",
              dataIndex: "sender",
              filters: senderFilters,
              onFilter: (value, r) => r.sender === value,
              sorter: (a, b) => a.sender.localeCompare(b.sender),
              render: (v: string) => <Text style={{ fontSize: 13 }}>{v}</Text>,
            },
            {
              title: "Тема",
              dataIndex: "subject",
              sorter: (a, b) => a.subject.localeCompare(b.subject),
              render: (v: string, l) => (
                <div style={{ lineHeight: 1.3 }}>
                  <Text strong style={{ fontSize: 13 }}>{v}</Text>
                  <div><Text type="secondary" style={{ fontSize: 11 }}>{instName(l.institutionId)}</Text></div>
                </div>
              ),
            },
            {
              title: "Дата",
              dataIndex: "date",
              width: 130,
              sorter: (a, b) => a.date.localeCompare(b.date),
              render: (v: string) => (
                <Text style={{ fontSize: 13, color: token.colorTextSecondary }}>{fmtDate(v)}</Text>
              ),
            },
            {
              title: "Срочность",
              dataIndex: "urgency",
              width: 110,
              align: "left",
              filters: [
                { text: "Обычная", value: "Обычная" },
                { text: "Срочная", value: "Срочная" },
                { text: "Очень срочная", value: "Очень срочная" },
              ],
              onFilter: (value, r) => r.urgency === value,
              render: (v: Letter["urgency"]) => (
                <Tag bordered={false} color={urgencyColor[v]} style={{ borderRadius: 999, fontSize: 12, paddingInline: 10 }}>
                  {v}
                </Tag>
              ),
            },
            {
              title: "Статус",
              dataIndex: "status",
              width: 150,
              align: "left",
              filters: [
                { text: "Новое", value: "new" },
                { text: "Назначен исполнитель", value: "routed" },
                { text: "Черновик ответа", value: "drafted" },
                { text: "Ответ отправлен", value: "sent" },
              ],
              onFilter: (value, r) => r.status === value,
              sorter: (a, b) => a.status.localeCompare(b.status),
              render: (s: LetterStatus) => (
                <Tag
                  bordered={false}
                  color={statusMeta[s].color}
                  style={{ borderRadius: 999, fontSize: 12, paddingInline: 10 }}
                >
                  {statusMeta[s].label}
                </Tag>
              ),
            },
          ]}
        />
        </Card>
      </motion.div>

      <Drawer
        width={600}
        open={!!active}
        onClose={close}
        title={active?.subject}
        footer={
          active ? (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <Button type="text" onClick={close}>
                Закрыть
              </Button>
              <Space>
                {active.status === "drafted" && !generating && (
                  <Button
                    type="text"
                    icon={<Icon icon={AiMagicIcon} size={16} />}
                    onClick={handleGenerate}
                  >
                    Сформировать заново
                  </Button>
                )}
                {active.status === "new" && (
                  <Button
                    type="primary"
                    loading={isSaving}
                    icon={<Icon icon={UserGroupIcon} size={16} />}
                    onClick={handleRoute}
                  >
                    Передать исполнителю
                  </Button>
                )}
                {active.status === "routed" && (
                  <Button
                    type="primary"
                    loading={generating}
                    disabled={generating}
                    icon={<Icon icon={AiMagicIcon} size={16} />}
                    onClick={handleGenerate}
                  >
                    {generating ? "ИИ формирует ответ…" : "Сформировать ответ"}
                  </Button>
                )}
                {active.status === "drafted" && (
                  <Button
                    type="primary"
                    loading={isSaving}
                    icon={<Icon icon={MailSend01Icon} size={16} />}
                    onClick={handleSend}
                  >
                    Отправить ответ
                  </Button>
                )}
              </Space>
            </div>
          ) : null
        }
      >
        <AnimatePresence mode="wait">
          {active && (
            <motion.div
              key={active.id}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.3 }}
            >
              <div className="flow-steps">
                <Steps
                  size="small"
                  current={generating ? 2 : statusMeta[active.status].step}
                  status={active.status === "sent" ? "finish" : "process"}
                  items={[
                    { title: "Принято" },
                    { title: "Маршрут" },
                    { title: "Черновик" },
                    { title: "Отправлено" },
                  ]}
                />
              </div>

              {!generating && (
                <div className={`flow-hint${active.status === "sent" ? " flow-hint-success" : ""}`}>
                  <Icon
                    icon={active.status === "sent" ? Tick02Icon : InformationCircleIcon}
                    size={15}
                    color={active.status === "sent" ? token.colorSuccess : token.colorTextTertiary}
                  />
                  <span>
                    {active.status === "new"
                      ? "Тема, срочность и маршрут определены. Следующий шаг – передать письмо исполнителю."
                      : active.status === "routed"
                        ? "Исполнитель назначен. Сформируйте черновик ответа – ИИ подготовит текст по шаблонам."
                        : active.status === "drafted"
                          ? "Черновик готов. Проверьте и при необходимости отредактируйте текст, затем отправьте."
                          : "Ответ отправлен и зафиксирован в журнале."}
                  </span>
                </div>
              )}

              <Card
                size="small"
                style={{ background: token.colorFillQuaternary, borderRadius: 14, marginBottom: 16, border: "none" }}
              >
                <Space direction="vertical" size={6} style={{ width: "100%" }}>
                  <Space size={8}>
                    <Icon icon={MailOpenIcon} size={16} color={token.colorTextSecondary} />
                    <Text strong style={{ fontSize: 13 }}>
                      Краткое содержание
                    </Text>
                  </Space>
                  <Text type="secondary">{active.summary}</Text>
                  <Space size={6} align="center">
                    <Icon icon={SparklesIcon} size={13} color={token.colorTextTertiary} />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Тема и срочность определены автоматически · уверенность {active.confidence}%
                    </Text>
                  </Space>
                </Space>
              </Card>

              <Row gutter={12} style={{ marginBottom: 16 }}>
                <Col span={12}>
                  <Card size="small" style={{ borderRadius: 12 }}>
                    <Space size={8}>
                      <Icon icon={Building03Icon} size={16} color={token.colorTextSecondary} />
                      <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Отдел
                        </Text>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{active.department}</div>
                      </div>
                    </Space>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" style={{ borderRadius: 12 }}>
                    <Space size={8}>
                      <Icon icon={UserGroupIcon} size={16} color={token.colorTextSecondary} />
                      <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Исполнитель
                        </Text>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{active.assignee}</div>
                      </div>
                    </Space>
                  </Card>
                </Col>
              </Row>

              {active.status === "new" ? (
                <div className="draft-placeholder">
                  Сначала передайте письмо исполнителю – затем ИИ подготовит черновик ответа.
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 10,
                    }}
                  >
                    <Space size={8}>
                      <Icon icon={PencilEdit01Icon} size={16} color={token.colorTextSecondary} />
                      <Text strong style={{ fontSize: 13 }}>
                        Ответ на письмо
                      </Text>
                    </Space>
                    {active.status === "drafted" && !generating && (
                      <Tag
                        bordered={false}
                        style={{ borderRadius: 999, fontSize: 11, background: "rgba(124,58,237,0.1)", color: "#7c3aed", margin: 0 }}
                      >
                        <Space size={4} align="center">
                          <Icon icon={SparklesIcon} size={12} color="#7c3aed" />
                          Подготовлено ИИ
                        </Space>
                      </Tag>
                    )}
                  </div>

                  {generating && (
                    <Card
                      size="small"
                      style={{ borderRadius: 12, marginBottom: 12, background: token.colorFillQuaternary, border: "none" }}
                    >
                      {AI_STAGES.map((s, idx) => {
                        const done = idx < aiStage;
                        const current = idx === aiStage;
                        return (
                          <div className="ai-stage" key={s.text} style={{ opacity: idx <= aiStage ? 1 : 0.4 }}>
                            {done ? (
                              <Icon icon={Tick02Icon} size={16} color={token.colorSuccess} />
                            ) : current ? (
                              <CircleSpinner size={15} strokeWidth={2.5} />
                            ) : (
                              <Icon icon={s.icon} size={16} color={token.colorTextQuaternary} />
                            )}
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: current ? 600 : 400,
                                color: done
                                  ? token.colorTextSecondary
                                  : current
                                    ? token.colorText
                                    : token.colorTextTertiary,
                              }}
                            >
                              {s.text}
                            </Text>
                          </div>
                        );
                      })}
                    </Card>
                  )}

                  {generating || active.status === "drafted" || active.status === "sent" ? (
                    <Suspense
                      fallback={
                        <div style={{ display: "flex", justifyContent: "center", padding: 28 }}>
                          <CircleSpinner />
                        </div>
                      }
                    >
                      <RichTextEditor
                        value={draft}
                        onChange={setDraft}
                        editable={active.status === "drafted" && !generating}
                        placeholder="Текст ответа…"
                      />
                    </Suspense>
                  ) : (
                    <div className="draft-placeholder">
                      Черновик ещё не сформирован. Нажмите «Сформировать ответ» – ИИ подготовит
                      текст по шаблонам и похожим обращениям.
                    </div>
                  )}

                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Drawer>
    </AnimatedPage>
  );
}
