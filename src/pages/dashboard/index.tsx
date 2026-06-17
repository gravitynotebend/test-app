import { useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Button, Card, Col, Drawer, Progress, Row, Space, Tag, Tooltip, Typography, theme as antdTheme } from "antd";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlarmClockCheckIcon,
  AnalyticsUpIcon,
  ArrowRight01Icon,
  Clock01Icon,
  CheckmarkCircle02Icon,
  InvoiceIcon,
  Mail01Icon,
  PencilEdit01Icon,
  SecurityCheckIcon,
  Task01Icon,
  Upload04Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/common/Icon";
import { FileTypeIcon } from "@/components/common/FileTypeIcon";
import { DocumentViewer } from "@/components/common/DocumentViewer";
import { AnimatedNumber } from "@/components/common/AnimatedNumber";
import { AnimatedPage, stagger, staggerItem } from "@/components/common/AnimatedPage";
import { useInstitution } from "@/contexts/InstitutionContext";
import { useAccent, tint } from "@/theme";
import { accountingDocs, documentsTrend, institutions, letters, recentDocuments, risks } from "@/mock/data";
import type { RecentDocument, RecentDocStatus } from "@/mock/data";
import { fmtDate } from "@/utils/date";

const { Title, Text } = Typography;

function useLayoutMode() {
  const ctx = useOutletContext<{ layoutMode: "header" | "sidebar-left" }>();
  return ctx?.layoutMode ?? "header";
}

export function DashboardPage() {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const layoutMode = useLayoutMode();
  const navigate = useNavigate();
  const { selectedId, selected } = useInstitution();

  const filterInst = <T extends { institutionId: number }>(rows: T[]) =>
    selectedId === "all" ? rows : rows.filter((r) => r.institutionId === selectedId);

  const docs = filterInst(accountingDocs);
  const riskRows = filterInst(risks);
  const letterRows = filterInst(letters);

  const pendingDocs = docs.filter((d) => d.status === "pending").length;
  const confirmedDocs = docs.filter((d) => d.status === "confirmed").length;
  const openRisks = riskRows.filter((r) => r.status !== "ok").length;
  const newLetters = letterRows.filter((l) => l.status === "new").length;
  const hoursSaved = Math.round(docs.length * 0.35 + letterRows.length * 0.6);

  const byInstitution = useMemo(
    () =>
      institutions.map((i) => ({
        name: i.shortName.replace(/«|»/g, "").slice(0, 12),
        Документы: accountingDocs.filter((d) => d.institutionId === i.id).length,
      })),
    [],
  );

  const kpis = [
    {
      icon: InvoiceIcon,
      color: accent.neutral,
      bg: tint(accent.neutral, 0.1),
      label: "Документов обработано",
      value: docs.length,
      delta: "+22%",
      deltaTone: "good" as const,
      foot: `${confirmedDocs} проведено · ${pendingDocs} на подтверждении`,
    },
    {
      icon: Clock01Icon,
      color: accent.neutral,
      bg: tint(accent.neutral, 0.1),
      label: "Ждут подтверждения",
      value: pendingDocs,
      delta: "−8%",
      deltaTone: "good" as const,
      foot: "Подтверждение проводки в один клик",
    },
    {
      icon: AlarmClockCheckIcon,
      color: accent.neutral,
      bg: tint(accent.neutral, 0.1),
      label: "Сэкономлено часов / мес",
      value: hoursSaved,
      delta: "+14%",
      deltaTone: "good" as const,
      foot: "Рутина обрабатывается автоматически",
    },
    {
      icon: SecurityCheckIcon,
      color: accent.red,
      bg: tint(accent.red, 0.14),
      label: "Открытых рисков",
      value: openRisks,
      delta: openRisks > 0 ? "требует действий" : "всё в норме",
      deltaTone: openRisks > 0 ? ("bad" as const) : ("good" as const),
      foot: "Контроль норм и лимитов",
    },
  ];

  const modules = [
    {
      icon: InvoiceIcon,
      title: "Учёт",
      desc: "Очередь первичных документов с готовым черновиком проводки и КОСГУ/КБК.",
      stat: `${pendingDocs} на подтверждении`,
      to: "/uchet",
      color: accent.blue,
    },
    {
      icon: SecurityCheckIcon,
      title: "Контроль",
      desc: "Риск-ориентированный подход: нормы, лимиты и автоматические отчёты.",
      stat: `${openRisks} рисков требуют внимания`,
      to: "/control",
      color: accent.red,
    },
    {
      icon: Mail01Icon,
      title: "Документооборот",
      desc: "Входящее письмо → отдел → исполнитель → черновик ответа.",
      stat: `${newLetters} новых писем`,
      to: "/docflow",
      color: accent.violet,
    },
  ];

  const workdayFlow = [
    {
      icon: InvoiceIcon,
      title: "1. Принять документ",
      text: "Скан, PDF или письмо попадает в очередь обработки.",
      color: accent.blue,
    },
    {
      icon: AnalyticsUpIcon,
      title: "2. Распознать и понять",
      text: "ИИ извлекает реквизиты, определяет тип операции, риск или тему обращения.",
      color: accent.violet,
    },
    {
      icon: PencilEdit01Icon,
      title: "3. Подготовить черновик",
      text: "Проводка, отчёт по риску или проект ответа уже собраны системой.",
      color: accent.amber,
    },
    {
      icon: CheckmarkCircle02Icon,
      title: "4. Подтвердить",
      text: "Сотрудник проверяет результат, подтверждает действие, запись уходит в аудит.",
      color: accent.green,
    },
  ];

  const pendingQueue = docs
    .filter((d) => d.status === "pending")
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4);

  const attentionRisks = riskRows
    .filter((r) => r.status !== "ok")
    .sort((a, b) => (a.status === b.status ? 0 : a.status === "breach" ? -1 : 1))
    .slice(0, 4);

  const urgentLetters = letterRows
    .filter((l) => l.status !== "sent" && l.urgency !== "Обычная")
    .slice(0, 4);

  const avgConfidence = docs.length
    ? Math.round((docs.reduce((s, d) => s + d.confidence, 0) / docs.length) * 10) / 10
    : 0;

  const riskColor = { ok: accent.green, warning: accent.amber, breach: accent.red } as const;

  const recentDocs = filterInst(recentDocuments);
  const [inspectDoc, setInspectDoc] = useState<RecentDocument | null>(null);
  const [viewerDoc, setViewerDoc] = useState<RecentDocument | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const statusMeta: Record<RecentDocStatus, { label: string; color: string }> = {
    received: { label: "Получен", color: accent.blue },
    processing: { label: "Обработка", color: accent.amber },
    ready: { label: "Готов", color: accent.green },
    sent: { label: "Отправлен", color: accent.violet },
    archived: { label: "В архиве", color: token.colorTextTertiary },
  };

  return (
    <AnimatedPage>
      {layoutMode === "header" && (
        <Space direction="vertical" size={6} style={{ marginBottom: 20 }}>
          <Title level={3} style={{ margin: 0, letterSpacing: "-0.02em" }}>
            Обзор
            <span
              aria-hidden
              style={{ display: "inline-block", width: 1, height: "0.7em", background: token.colorBorder, margin: "0 14px", verticalAlign: "middle", borderRadius: 1 }}
            />
            <span style={{ fontWeight: 500, color: token.colorTextSecondary }}>
              {selected ? selected.shortName : "Централизованная бухгалтерия"}
            </span>
          </Title>
          <Text type="secondary">
            Учёт, контроль и документооборот в одном окне. Все данные хранятся локально.
          </Text>
        </Space>
      )}

      <motion.div variants={stagger} initial="hidden" animate="show">
        <Row gutter={[16, 16]}>
          {kpis.map((k) => {
            const toneColor = k.deltaTone === "bad" ? accent.red : token.colorTextTertiary;
            return (
              <Col xs={12} sm={12} xl={6} key={k.label}>
                <motion.div variants={staggerItem}>
                  <Tooltip title={k.foot} placement="bottom">
                    <Card className="surface-card kpi-card" styles={{ body: { padding: "12px 14px" } }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="tile-icon" style={{ width: 36, height: 36, background: k.bg, flex: "none" }}>
                          <Icon icon={k.icon} size={18} color={k.color} strokeWidth={2} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
                            <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.05 }}>
                              <AnimatedNumber value={k.value} />
                            </span>
                            <span style={{ fontSize: 11, fontWeight: 600, color: toneColor }}>{k.delta}</span>
                          </div>
                          <Text type="secondary" style={{ fontSize: 11.5, display: "block", marginTop: 2, lineHeight: 1.2 }}>
                            {k.label}
                          </Text>
                        </div>
                      </div>
                    </Card>
                  </Tooltip>
                </motion.div>
              </Col>
            );
          })}
        </Row>
      </motion.div>

      <Card className="surface-card" style={{ marginTop: 16 }} styles={{ body: { padding: 18 } }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <Space size={10} align="start">
            <div className="tile-icon" style={{ width: 40, height: 40, background: tint(accent.neutral, 0.1), flex: "none" }}>
              <Icon icon={Task01Icon} size={20} color={accent.neutral} />
            </div>
            <div>
              <Title level={5} style={{ margin: 0 }}>Как бухгалтер работает в системе</Title>
              <Text type="secondary" style={{ fontSize: 13 }}>
                Единый сценарий из анализа: система готовит результат, сотрудник проверяет и подтверждает.
              </Text>
            </div>
          </Space>
          <Tag bordered={false} style={{ borderRadius: 999, color: token.colorTextSecondary, background: token.colorFillTertiary }}>
            документ → результат → аудит
          </Tag>
        </div>

        <Row gutter={[12, 12]}>
          {workdayFlow.map((step, index) => (
            <Col xs={24} sm={12} xl={6} key={step.title}>
              <div
                className="field-row"
                style={{
                  height: "100%",
                  padding: 12,
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  borderColor: token.colorBorderSecondary,
                }}
              >
                <div className="tile-icon" style={{ width: 32, height: 32, background: tint(accent.neutral, 0.1), flex: "none" }}>
                  <Icon icon={step.icon} size={16} color={accent.neutral} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                    <Text strong style={{ fontSize: 13 }}>{step.title}</Text>
                    {index < workdayFlow.length - 1 && <Icon icon={ArrowRight01Icon} size={14} color={token.colorTextTertiary} />}
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>{step.text}</Text>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={15}>
          <Card
            className="surface-card"
            title={
              <Space size={8}>
                <Icon icon={AnalyticsUpIcon} size={18} color={token.colorPrimary} />
                <span>Поток документов по месяцам</span>
              </Space>
            }
            extra={<Tag color="blue" bordered={false}>+22% к апрелю</Tag>}
          >
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={documentsTrend} margin={{ left: -18, right: 8, top: 6 }}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={token.colorPrimary} stopOpacity={0.45} />
                      <stop offset="95%" stopColor={token.colorPrimary} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accent.green} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={accent.green} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={token.colorBorderSecondary} vertical={false} />
                  <XAxis dataKey="month" stroke={token.colorTextTertiary} fontSize={12} tickLine={false} />
                  <YAxis stroke={token.colorTextTertiary} fontSize={12} tickLine={false} axisLine={false} />
                  <RTooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: `1px solid ${token.colorBorderSecondary}`,
                      background: token.colorBgElevated,
                    }}
                  />
                  <Area type="monotone" dataKey="Обработано" stroke={token.colorPrimary} strokeWidth={2.5} fill="url(#g1)" />
                  <Area type="monotone" dataKey="Подтверждено" stroke={accent.green} strokeWidth={2.5} fill="url(#g2)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          <Card
            className="surface-card"
            style={{ height: "100%" }}
            title={
              <Space size={8}>
                <Icon icon={InvoiceIcon} size={18} color={token.colorPrimary} />
                <span>Документы по учреждениям</span>
              </Space>
            }
          >
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byInstitution} margin={{ left: -22, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={token.colorBorderSecondary} vertical={false} />
                  <XAxis dataKey="name" stroke={token.colorTextTertiary} fontSize={10} interval={0} tickLine={false} angle={-18} textAnchor="end" height={50} />
                  <YAxis stroke={token.colorTextTertiary} fontSize={11} tickLine={false} axisLine={false} />
                  <RTooltip
                    cursor={{ fill: `${token.colorPrimary}14` }}
                    contentStyle={{
                      borderRadius: 12,
                      border: `1px solid ${token.colorBorderSecondary}`,
                      background: token.colorBgElevated,
                    }}
                  />
                  <Bar dataKey="Документы" fill={token.colorPrimary} radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      <div
        style={{
          marginTop: 26,
          marginBottom: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <Title level={4} style={{ margin: 0, letterSpacing: "-0.01em" }}>
          Требуют внимания
        </Title>
        <Space size={8} align="center">
          <Icon icon={AnalyticsUpIcon} size={16} color={token.colorTextTertiary} />
          <Text type="secondary" style={{ fontSize: 13 }}>
            Средняя точность распознавания AI
          </Text>
          <Text strong style={{ fontSize: 14 }}>
            {avgConfidence}%
          </Text>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card
            className="surface-card"
            styles={{ body: { padding: 14 } }}
            title={
              <Space size={8}>
                <Icon icon={InvoiceIcon} size={18} color={token.colorTextSecondary} />
                <span>Очередь подтверждения</span>
              </Space>
            }
            extra={
              <Tag bordered={false} style={{ borderRadius: 999 }}>
                {pendingDocs}
              </Tag>
            }
          >
            {pendingQueue.length === 0 ? (
              <Text type="secondary" style={{ fontSize: 13 }}>
                Очередь пуста – всё подтверждено.
              </Text>
            ) : (
              pendingQueue.map((d) => (
                <div
                  key={d.id}
                  className="field-row"
                  onClick={() => navigate("/uchet")}
                  style={{ padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}
                >
                  <div className="tile-icon" style={{ width: 30, height: 30, background: tint(accent.neutral, 0.1), flex: "none" }}>
                    <Icon icon={InvoiceIcon} size={15} color={accent.neutral} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {d.docType} {d.number}
                    </div>
                    <Text type="secondary" style={{ fontSize: 11, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {d.counterparty}
                    </Text>
                  </div>
                  <div style={{ textAlign: "right", flex: "none" }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{d.amount.toLocaleString("ru-RU")} ₽</div>
                    <Text style={{ fontSize: 11, color: token.colorTextTertiary }}>{d.confidence}%</Text>
                  </div>
                </div>
              ))
            )}
            <div
              className="field-row"
              onClick={() => navigate("/uchet")}
              style={{ marginTop: 6, padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: 500, color: token.colorTextSecondary }}>Открыть учёт</Text>
              <Icon icon={ArrowRight01Icon} size={16} color={token.colorTextTertiary} />
            </div>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card
            className="surface-card"
            styles={{ body: { padding: 14 } }}
            title={
              <Space size={8}>
                <Icon icon={SecurityCheckIcon} size={18} color={accent.red} />
                <span>Контроль рисков</span>
              </Space>
            }
            extra={
              <Tag color="red" bordered={false} style={{ borderRadius: 999 }}>
                {openRisks}
              </Tag>
            }
          >
            {attentionRisks.length === 0 ? (
              <Text type="secondary" style={{ fontSize: 13 }}>
                Отклонений не выявлено.
              </Text>
            ) : (
              attentionRisks.map((r) => {
                const pct = r.norm === 0 ? (r.fact > 0 ? 100 : 0) : Math.min(Math.round((r.fact / r.norm) * 100), 140);
                const c = riskColor[r.status];
                const over = pct > 100;
                return (
                  <div
                    key={r.id}
                    className="field-row"
                    onClick={() => navigate("/control")}
                    style={{ padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: 999, background: c, flex: "none" }} />
                    <div style={{ minWidth: 0, flex: 1, fontWeight: 500, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {r.title}
                    </div>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: over ? c : token.colorTextSecondary,
                        background: tint(c, over ? 0.12 : 0.08),
                        borderRadius: 999,
                        padding: "1px 8px",
                        flex: "none",
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                );
              })
            )}
            <div
              className="field-row"
              onClick={() => navigate("/control")}
              style={{ marginTop: 6, padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: 500, color: accent.red }}>Открыть контроль</Text>
              <Icon icon={ArrowRight01Icon} size={16} color={accent.red} />
            </div>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card
            className="surface-card"
            styles={{ body: { padding: 14 } }}
            title={
              <Space size={8}>
                <Icon icon={Mail01Icon} size={18} color={token.colorTextSecondary} />
                <span>Срочные обращения</span>
              </Space>
            }
            extra={
              <Tag bordered={false} style={{ borderRadius: 999 }}>
                {urgentLetters.length}
              </Tag>
            }
          >
            {urgentLetters.length === 0 ? (
              <Text type="secondary" style={{ fontSize: 13 }}>
                Срочных обращений нет.
              </Text>
            ) : (
              urgentLetters.map((l) => {
                const dot = l.urgency === "Очень срочная" ? accent.red : accent.amber;
                return (
                  <div
                    key={l.id}
                    className="field-row"
                    onClick={() => navigate("/docflow")}
                    style={{ padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 10 }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: 999, background: dot, flex: "none" }} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {l.subject}
                      </div>
                      <Text type="secondary" style={{ fontSize: 11, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {l.assignee}
                        <span
                          aria-hidden
                          style={{ display: "inline-block", width: 1, height: "0.85em", background: token.colorBorder, margin: "0 7px", verticalAlign: "-1px" }}
                        />
                        {fmtDate(l.date)}
                      </Text>
                    </div>
                    <Text style={{ fontSize: 11, color: dot, fontWeight: 500, flex: "none" }}>{l.urgency}</Text>
                  </div>
                );
              })
            )}
            <div
              className="field-row"
              onClick={() => navigate("/docflow")}
              style={{ marginTop: 6, padding: "8px 10px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: 500, color: token.colorTextSecondary }}>Открыть документооборот</Text>
              <Icon icon={ArrowRight01Icon} size={16} color={token.colorTextTertiary} />
            </div>
          </Card>
        </Col>
      </Row>

      <div
        style={{
          marginTop: 26,
          marginBottom: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <Title level={4} style={{ margin: 0, letterSpacing: "-0.01em" }}>
          Последние документы
        </Title>
        <Button icon={<Icon icon={Upload04Icon} size={15} />} onClick={() => setUploadOpen(true)}>
          Проверить свой документ
        </Button>
      </div>
      <Row gutter={[12, 12]}>
        {recentDocs.slice(0, 8).map((doc) => {
          const sm = statusMeta[doc.status];
          return (
            <Col xs={12} sm={8} lg={6} key={doc.id}>
              <Card
                className="surface-card"
                onClick={() => setInspectDoc(doc)}
                style={{ cursor: "pointer" }}
                styles={{ body: { padding: 12 } }}
              >
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <div style={{ display: "grid", placeItems: "center", flex: "none", paddingTop: 1 }}>
                    <FileTypeIcon ext={doc.ext} size={32} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 12.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {doc.name}
                    </div>
                    <Text type="secondary" style={{ fontSize: 11, display: "block", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {doc.from}
                    </Text>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
                      <Tag
                        bordered={false}
                        style={{ borderRadius: 999, paddingInline: 6, fontSize: 10, fontWeight: 600, color: sm.color, background: `${sm.color}18`, border: `1px solid ${sm.color}30` }}
                      >
                        {sm.label}
                      </Tag>
                      {doc.confidence != null && (
                        <Text style={{ fontSize: 10, color: token.colorTextTertiary, fontWeight: 500 }}>
                          {doc.confidence}%
                        </Text>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      <Drawer
        title={
          inspectDoc ? (
            <Space size={10} align="center">
              <FileTypeIcon ext={inspectDoc.ext} size={28} />
              <span style={{ fontWeight: 600 }}>{inspectDoc.name}</span>
            </Space>
          ) : null
        }
        placement="right"
        width={440}
        open={!!inspectDoc}
        onClose={() => setInspectDoc(null)}
        styles={{ body: { padding: 0 } }}
      >
        {inspectDoc && (() => {
          const d = inspectDoc;
          const sm = statusMeta[d.status];
          return (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {/* Header with file type & status */}
              <div
                style={{
                  padding: "20px 20px 16px",
                  borderBottom: `1px solid ${token.colorBorderSecondary}`,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <div style={{ display: "grid", placeItems: "center", flex: "none" }}>
                  <FileTypeIcon ext={d.ext} size={52} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.2 }}>{d.name}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                    <Tag
                      bordered={false}
                      style={{ borderRadius: 999, paddingInline: 10, fontSize: 12, fontWeight: 600, color: sm.color, background: `${sm.color}18`, border: `1px solid ${sm.color}30` }}
                    >
                      {sm.label}
                    </Tag>
                    <Text style={{ fontSize: 12, color: token.colorTextTertiary }}>
                      {d.ext.toUpperCase()}
                      <span
                        aria-hidden
                        style={{ display: "inline-block", width: 1, height: "0.85em", background: token.colorBorder, margin: "0 7px", verticalAlign: "-1px" }}
                      />
                      {d.size}
                    </Text>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="field-row" style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>От кого</Text>
                    <Text style={{ fontSize: 13, fontWeight: 500 }}>{d.from}</Text>
                  </div>
                </div>
                <div className="field-row" style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Кому</Text>
                    <Text style={{ fontSize: 13, fontWeight: 500 }}>{d.to}</Text>
                  </div>
                </div>
                <div className="field-row" style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Дата</Text>
                    <Text style={{ fontSize: 13, fontWeight: 500 }}>{fmtDate(d.date)}</Text>
                  </div>
                </div>
                <div className="field-row" style={{ padding: "10px 12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>Учреждение</Text>
                    <Text style={{ fontSize: 13, fontWeight: 500 }}>
                      {institutions.find((i) => i.id === d.institutionId)?.shortName ?? "–"}
                    </Text>
                  </div>
                </div>

                {d.confidence != null && (
                  <div className="field-row" style={{ padding: "10px 12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>Точность распознавания AI</Text>
                      <Text style={{ fontSize: 13, fontWeight: 600 }}>{d.confidence}%</Text>
                    </div>
                    <Progress
                      className="cell-progress"
                      percent={d.confidence}
                      showInfo={false}
                      strokeColor={accent.neutral}
                      trailColor={token.colorFillSecondary}
                      size="small"
                    />
                  </div>
                )}

                <div className="field-row" style={{ padding: "12px" }}>
                  <Space direction="vertical" size={8} style={{ width: "100%" }}>
                    <Text strong style={{ fontSize: 13 }}>Следующий шаг</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {d.status === "ready"
                        ? "Документ уже распознан и готов к проверке проводки в разделе «Учёт»."
                        : d.status === "processing"
                          ? "Система ещё извлекает реквизиты и подбирает КОСГУ/КБК. После обработки он появится в очереди подтверждения."
                          : d.status === "received"
                            ? "Нужно определить маршрут: отправить в учёт, контроль или документооборот по содержанию документа."
                            : d.status === "sent"
                              ? "Документ отправлен адресату, действие сохранено в журнале."
                              : "Документ закрыт и хранится в архиве вместе с историей обработки."}
                    </Text>
                  </Space>
                </div>
              </div>

              {/* Actions */}
              <div
                style={{
                  padding: "16px 20px",
                  borderTop: `1px solid ${token.colorBorderSecondary}`,
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                {d.status === "ready" && (
                  <Button type="primary" onClick={() => { navigate("/uchet"); setInspectDoc(null); }}>
                    Подтвердить проводку
                  </Button>
                )}
                {d.status === "processing" && (
                  <Button type="primary" onClick={() => { navigate("/uchet"); setInspectDoc(null); }}>
                    Открыть в учёте
                  </Button>
                )}
                {d.status === "received" && (
                  <Button type="primary" onClick={() => { navigate("/docflow"); setInspectDoc(null); }}>
                    Маршрутизировать
                  </Button>
                )}
                <Button icon={<Icon icon={ViewIcon} size={15} />} onClick={() => setViewerDoc(d)}>
                  Оригинал
                </Button>
                <Button onClick={() => setInspectDoc(null)}>Закрыть</Button>
              </div>
            </div>
          );
        })()}
      </Drawer>

      <Title level={4} style={{ marginTop: 26, marginBottom: 14, letterSpacing: "-0.01em" }}>
        Модули платформы
      </Title>
      <Row gutter={[16, 16]}>
        {modules.map((m) => {
          const isAttention = m.color === accent.red;
          const iconColor = isAttention ? accent.red : accent.neutral;
          return (
          <Col xs={24} md={8} key={m.title}>
            <Card
              className="surface-card"
              onClick={() => navigate(m.to)}
              style={{ cursor: "pointer" }}
              styles={{ body: { padding: 22 } }}
            >
                <div className="tile-icon" style={{ width: 46, height: 46, background: tint(iconColor, isAttention ? 0.14 : 0.1), marginBottom: 16 }}>
                  <Icon icon={m.icon} size={23} color={iconColor} strokeWidth={2} />
                </div>
                <Title level={5} style={{ margin: "0 0 6px" }}>
                  {m.title}
                </Title>
                <Text type="secondary" style={{ fontSize: 13 }}>
                  {m.desc}
                </Text>
                <div
                  style={{
                    marginTop: 18,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  {isAttention ? (
                    <Tag color="red" bordered={false} style={{ borderRadius: 999, paddingInline: 12 }}>
                      {m.stat}
                    </Tag>
                  ) : (
                    <Tag bordered={false} style={{ borderRadius: 999, paddingInline: 12 }}>
                      {m.stat}
                    </Tag>
                  )}
                  <Icon icon={ArrowRight01Icon} size={18} color={token.colorTextTertiary} />
                </div>
              </Card>
          </Col>
          );
        })}
      </Row>

      <DocumentViewer
        open={!!viewerDoc}
        onClose={() => setViewerDoc(null)}
        docName={viewerDoc?.name ?? ""}
        docNumber={viewerDoc?.name}
      />
      <DocumentViewer open={uploadOpen} onClose={() => setUploadOpen(false)} uploadMode />
    </AnimatedPage>
  );
}
