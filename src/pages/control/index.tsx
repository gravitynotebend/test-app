import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useList } from "@refinedev/core";
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Empty,
  Progress,
  Row,
  Segmented,
  Space,
  Table,
  Tag,
  Typography,
  theme as antdTheme,
} from "antd";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckmarkCircle02Icon,
  DocumentValidationIcon,
  SecurityCheckIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/common/Icon";
import { Spinner } from "@/components/common/Spinner";
import { AnimatedPage } from "@/components/common/AnimatedPage";
import { PageHeader } from "@/components/common/PageHeader";
import { SummaryBar } from "@/components/common/SummaryBar";
import { useInstitution } from "@/contexts/InstitutionContext";
import { useAccent } from "@/theme";
import { institutions } from "@/mock/data";
import type { RiskItem, RiskStatus } from "@/types";

const { Text, Paragraph } = Typography;

function useLayoutMode() {
  const ctx = useOutletContext<{ layoutMode: "header" | "sidebar-left" }>();
  return ctx?.layoutMode ?? "header";
}

const statusMeta: Record<RiskStatus, { color: string; label: string }> = {
  ok: { color: "green", label: "В норме" },
  warning: { color: "gold", label: "Внимание" },
  breach: { color: "red", label: "Превышение" },
};

export function ControlPage() {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const layoutMode = useLayoutMode();
  const { selectedId } = useInstitution();
  const statusStroke: Record<RiskStatus, string> = {
    ok: accent.green,
    warning: accent.amber,
    breach: accent.red,
  };
  const [statusFilter, setStatusFilter] = useState<RiskStatus | "all">("all");
  const [active, setActive] = useState<RiskItem | null>(null);
  const [generating, setGenerating] = useState(false);
  const [reportReady, setReportReady] = useState(false);

  const filters = useMemo(() => {
    const f: any[] = [];
    if (selectedId !== "all") f.push({ field: "institutionId", operator: "eq", value: selectedId });
    if (statusFilter !== "all") f.push({ field: "status", operator: "eq", value: statusFilter });
    return f;
  }, [selectedId, statusFilter]);

  const { data, isLoading } = useList<RiskItem>({
    resource: "risks",
    filters,
    pagination: { mode: "off" },
  });

  const rows = data?.data ?? [];
  const breaches = rows.filter((r) => r.status === "breach").length;
  const warnings = rows.filter((r) => r.status === "warning").length;
  const ok = rows.filter((r) => r.status === "ok").length;

  const categoryFilters = useMemo(
    () => [...new Set(rows.map((r) => r.category))].map((c) => ({ text: c, value: c })),
    [rows],
  );

  const openDrawer = (r: RiskItem) => {
    setActive(r);
    setReportReady(false);
    setGenerating(false);
  };

  const generateReport = () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      setReportReady(true);
    }, 1400);
  };

  const instName = (id: number) => institutions.find((i) => i.id === id)?.shortName ?? "–";

  const summaryStats = [
    { label: "Превышения", value: breaches },
    { label: "Внимание", value: warnings },
    { label: "В норме", value: ok },
    { label: "Проверок / сутки", value: 24 },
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
              icon={SecurityCheckIcon}
              color={accent.red}
              title="Контроль – риск-ориентированный подход"
              subtitle="Сверка факта с нормами и лимитами – отклонения подсвечиваются, отчёт формируется автоматически."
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

      <Segmented
        style={{ marginBottom: 16 }}
        value={statusFilter}
        onChange={(v) => setStatusFilter(v as RiskStatus | "all")}
        options={[
          { label: "Все", value: "all" },
          { label: "Превышения", value: "breach" },
          { label: "Внимание", value: "warning" },
          { label: "В норме", value: "ok" },
        ]}
      />

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}>
        <Card className="surface-card" styles={{ body: { padding: 0 } }}>
          <Table<RiskItem>
          rowKey="id"
          loading={isLoading}
          dataSource={rows}
          pagination={false}
          className="compact-table"
          locale={{ emptyText: <Empty description="Нет рисков по выбранному фильтру" /> }}
          onRow={(r) => ({ onClick: () => openDrawer(r), style: { cursor: "pointer" } })}
          columns={[
            {
              title: "Категория",
              dataIndex: "category",
              width: 140,
              filters: categoryFilters,
              onFilter: (value, r) => r.category === value,
              sorter: (a, b) => a.category.localeCompare(b.category),
              render: (v: string) => <Tag bordered={false}>{v}</Tag>,
            },
            {
              title: "Название",
              dataIndex: "title",
              sorter: (a, b) => a.title.localeCompare(b.title),
              render: (v: string, r) => (
                <div style={{ lineHeight: 1.3 }}>
                  <div style={{ fontWeight: 600 }}>{v}</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>{instName(r.institutionId)}</Text>
                </div>
              ),
            },
            {
              title: "Факт",
              dataIndex: "fact",
              align: "center",
              width: 110,
              sorter: (a, b) => a.fact - b.fact,
              render: (v: number, r) => (
                <Text strong style={{ color: statusStroke[r.status], fontSize: 13 }}>
                  {v.toLocaleString("ru-RU")}
                </Text>
              ),
            },
            {
              title: "Норма",
              dataIndex: "norm",
              align: "center",
              width: 110,
              sorter: (a, b) => a.norm - b.norm,
              render: (v: number) => (
                <Text style={{ fontSize: 13, color: token.colorTextSecondary }}>{v.toLocaleString("ru-RU")}</Text>
              ),
            },
            {
              title: "Прогресс",
              dataIndex: "fact",
              width: 140,
              sorter: (a, b) => {
                const pa = a.norm === 0 ? (a.fact > 0 ? 100 : 0) : a.fact / a.norm;
                const pb = b.norm === 0 ? (b.fact > 0 ? 100 : 0) : b.fact / b.norm;
                return pa - pb;
              },
              render: (v: number, r) => {
                const pct = r.norm === 0 ? (v > 0 ? 100 : 0) : Math.min(Math.round((v / r.norm) * 100), 140);
                return (
                  <div className="cell-progress">
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                      <span style={{ fontSize: 11, color: token.colorTextTertiary }}>{pct}%</span>
                    </div>
                    <Progress
                      percent={pct}
                      showInfo={false}
                      strokeColor={statusStroke[r.status]}
                      trailColor={token.colorFillSecondary}
                      size="small"
                    />
                  </div>
                );
              },
            },
            {
              title: "Статус",
              dataIndex: "status",
              width: 130,
              align: "left",
              filters: [
                { text: "В норме", value: "ok" },
                { text: "Внимание", value: "warning" },
                { text: "Превышение", value: "breach" },
              ],
              onFilter: (value, r) => r.status === value,
              sorter: (a, b) => a.status.localeCompare(b.status),
              render: (s: RiskStatus) => {
                const meta = statusMeta[s];
                return (
                  <Tag
                    bordered={false}
                    color={meta.color}
                    style={{ borderRadius: 999, fontSize: 12, paddingInline: 10 }}
                  >
                    {meta.label}
                  </Tag>
                );
              },
            },
          ]}
          />
        </Card>
      </motion.div>

      <Drawer
        width={520}
        open={!!active}
        onClose={() => setActive(null)}
        title={active?.title}
      >
        {active && (
          <Space direction="vertical" size={16} style={{ width: "100%" }}>
            <Space wrap>
              <Tag bordered={false} color={statusMeta[active.status].color}>{statusMeta[active.status].label}</Tag>
              <Tag bordered={false}>{active.category}</Tag>
              <Tag bordered={false}>{instName(active.institutionId)}</Tag>
            </Space>

            <Alert
              type={active.status === "breach" ? "error" : active.status === "warning" ? "warning" : "success"}
              style={{ borderRadius: 12 }}
              message={
                active.status === "breach"
                  ? "Контроль сработал: факт превышает норму. Сформируйте отчёт, приложите его к проверке и передайте ответственному."
                  : active.status === "warning"
                    ? "Показатель приближается к лимиту или требует пояснения. Система подготовит текст рекомендации."
                    : "Нарушений не найдено. Можно сформировать справку-подтверждение для архива."
              }
            />

            <Row gutter={12}>
              <Col span={12}>
                <Card size="small" style={{ borderRadius: 14 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Факт
                  </Text>
                  <div style={{ fontSize: 22, fontWeight: 700, color: statusStroke[active.status], whiteSpace: "nowrap" }}>
                    {active.fact.toLocaleString("ru-RU")} {active.unit}
                  </div>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" style={{ borderRadius: 14 }}>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Норма / лимит
                  </Text>
                  <div style={{ fontSize: 22, fontWeight: 700, whiteSpace: "nowrap" }}>{active.norm.toLocaleString("ru-RU")} {active.unit}</div>
                </Card>
              </Col>
            </Row>

            <Card
              style={{ background: token.colorFillQuaternary, borderRadius: 14 }}
              styles={{ body: { padding: 16 } }}
            >
              <Space style={{ justifyContent: "space-between", width: "100%", marginBottom: 10 }}>
                <Space size={8}>
                  <Icon icon={DocumentValidationIcon} size={18} color={token.colorPrimary} />
                  <Text strong>Автоматический отчёт</Text>
                </Space>
                {!reportReady && (
                  <Button
                    type="primary"
                    size="small"
                    loading={generating}
                    icon={<Icon icon={DocumentValidationIcon} size={15} />}
                    onClick={generateReport}
                  >
                    {generating ? "Формирую…" : "Сформировать"}
                  </Button>
                )}
              </Space>

              <AnimatePresence mode="wait">
                {generating && (
                  <motion.div
                    key="gen"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Spinner label="Формируем текст отчёта…" />
                  </motion.div>
                )}
                {(reportReady || (!generating && active.status !== "ok")) && !generating && (
                  <motion.div
                    key="report"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4 }}
                  >
                    <Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>{active.report}</Paragraph>
                  </motion.div>
                )}
                {!reportReady && !generating && active.status === "ok" && (
                  <Text type="secondary">Нажмите «Сформировать», чтобы получить текст отчёта.</Text>
                )}
              </AnimatePresence>
            </Card>

            <Space align="start" size={8}>
              <Icon icon={CheckmarkCircle02Icon} size={16} color={token.colorSuccess} />
              <Text type="secondary" style={{ fontSize: 12 }}>
                Обновлено {active.updatedAt}. Отчёт можно выгрузить в Word/PDF и приложить к проверке.
              </Text>
            </Space>
          </Space>
        )}
      </Drawer>

    </AnimatedPage>
  );
}
