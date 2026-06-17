import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useList, useUpdate } from "@refinedev/core";
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Empty,
  Input,
  Row,
  Segmented,
  Space,
  Table,
  Tag,
  Typography,
  message,
  theme as antdTheme,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight01Icon,
  Calculator01Icon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  CheckmarkCircle02Icon,
  InvoiceIcon,
  Search01Icon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/common/Icon";
import { AnimatedPage } from "@/components/common/AnimatedPage";
import { PageHeader } from "@/components/common/PageHeader";
import { SummaryBar } from "@/components/common/SummaryBar";
import { useInstitution } from "@/contexts/InstitutionContext";
import { useAccent, tint } from "@/theme";
import { accountingDocs, institutions } from "@/mock/data";
import { DocumentViewer } from "@/components/common/DocumentViewer";
import { DocumentTimeline, type TimelineStep } from "@/components/common/DocumentTimeline";
import type { AccountingDoc, DocStatus } from "@/types";

const { Text } = Typography;

function useLayoutMode() {
  const ctx = useOutletContext<{ layoutMode: "header" | "sidebar-left" }>();
  return ctx?.layoutMode ?? "header";
}

const statusMeta: Record<DocStatus, { color: string; label: string }> = {
  pending: { color: "gold", label: "На подтверждении" },
  confirmed: { color: "green", label: "Проведено" },
  rejected: { color: "red", label: "Отклонено" },
};

export function UchetPage() {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const layoutMode = useLayoutMode();
  const { selectedId } = useInstitution();
  const [statusFilter, setStatusFilter] = useState<DocStatus | "all">("pending");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<AccountingDoc | null>(null);
  const [viewerDoc, setViewerDoc] = useState<AccountingDoc | null>(null);

  const filters = useMemo(() => {
    const f: any[] = [];
    if (selectedId !== "all") f.push({ field: "institutionId", operator: "eq", value: selectedId });
    if (statusFilter !== "all") f.push({ field: "status", operator: "eq", value: statusFilter });
    return f;
  }, [selectedId, statusFilter]);

  const { data, isLoading, refetch } = useList<AccountingDoc>({
    resource: "documents",
    filters,
    pagination: { pageSize: 8 },
    sorters: [{ field: "date", order: "desc" }],
  });

  const { mutate, isLoading: isSaving } = useUpdate();

  const rows = (data?.data ?? []).filter((d) =>
    search ? d.counterparty.toLowerCase().includes(search.toLowerCase()) || d.number.includes(search) : true,
  );

  const docTypeFilters = useMemo(
    () => [...new Set(rows.map((r) => r.docType))].map((t) => ({ text: t, value: t })),
    [rows],
  );

  const setStatus = (doc: AccountingDoc, status: DocStatus) => {
    mutate(
      { resource: "documents", id: doc.id, values: { status }, successNotification: false, errorNotification: false },
      {
        onSuccess: () => {
          message.success(
            status === "confirmed"
              ? `Проводка по ${doc.number} проведена и зафиксирована в журнале операций`
              : `Документ ${doc.number} возвращён на уточнение`,
          );
          setActive(null);
          refetch();
        },
      },
    );
  };

  const instName = (id: number) => institutions.find((i) => i.id === id)?.shortName ?? "–";

  const instDocs = selectedId === "all" ? accountingDocs : accountingDocs.filter((d) => d.institutionId === selectedId);
  const pendingTotal = instDocs.filter((d) => d.status === "pending").length;
  const confirmedTotal = instDocs.filter((d) => d.status === "confirmed").length;

  const summaryStats = [
    { label: "На подтверждении", value: pendingTotal },
    { label: "Проведено", value: confirmedTotal },
    { label: "Ср. время / док.", value: "~8 сек" },
  ];

  const columns: ColumnsType<AccountingDoc> = [
    {
      title: "Документ",
      dataIndex: "number",
      filters: docTypeFilters,
      onFilter: (value, r) => r.docType === value,
      sorter: (a, b) => a.number.localeCompare(b.number),
      render: (_, r) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="tile-icon" style={{ width: 32, height: 32, background: tint(accent.blue, 0.12) }}>
            <Icon icon={InvoiceIcon} size={16} color={accent.blue} />
          </div>
          <div style={{ lineHeight: 1.25 }}>
            <div style={{ fontWeight: 600, fontSize: 13 }}>
              {r.docType} {r.number}
            </div>
            <Text style={{ fontSize: 11, color: token.colorTextSecondary }}>
              {r.counterparty}
            </Text>
          </div>
        </div>
      ),
    },
    { title: "Учреждение", dataIndex: "institutionId", responsive: ["lg"], render: (id) => <Text style={{ fontSize: 12, color: token.colorTextSecondary }}>{instName(id)}</Text> },
    {
      title: "Операция / КОСГУ",
      dataIndex: "operation",
      responsive: ["xl"],
      sorter: (a, b) => a.operation.localeCompare(b.operation),
      render: (_, r) => (
        <div style={{ lineHeight: 1.3 }}>
          <div style={{ fontSize: 13 }}>{r.operation}</div>
          <Tag bordered={false} style={{ marginTop: 4, fontSize: 11 }}>КОСГУ {r.kosgu}</Tag>
        </div>
      ),
    },
    {
      title: "Сумма",
      dataIndex: "amount",
      align: "center",
      width: 120,
      sorter: (a, b) => a.amount - b.amount,
      render: (v: number) => <Text strong style={{ fontSize: 13 }}>{v.toLocaleString("ru-RU")} ₽</Text>,
    },
    {
      title: "Статус",
      dataIndex: "status",
      align: "left",
      width: 140,
      filters: [
        { text: "На подтверждении", value: "pending" },
        { text: "Проведено", value: "confirmed" },
        { text: "Отклонено", value: "rejected" },
      ],
      onFilter: (value, r) => r.status === value,
      sorter: (a, b) => a.status.localeCompare(b.status),
      render: (s: DocStatus) => (
        <Tag bordered={false} color={statusMeta[s].color} style={{ borderRadius: 999, fontSize: 12, paddingInline: 10 }}>
          {statusMeta[s].label}
        </Tag>
      ),
    },
    {
      title: "",
      key: "action",
      align: "right",
      width: 50,
      render: (_, r) => (
        <Button type="text" shape="circle" onClick={() => setActive(r)} icon={<Icon icon={ArrowRight01Icon} size={18} />} />
      ),
    },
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
              icon={InvoiceIcon}
              color={accent.blue}
              title="Учёт – очередь подтверждения"
              subtitle="Первичные документы с готовым черновиком проводки – проверьте и подтвердите в один клик."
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

      <Card className="surface-card" styles={{ body: { padding: 16 } }}>
        <Space wrap style={{ justifyContent: "space-between", width: "100%", marginBottom: 14 }}>
          <Segmented
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as DocStatus | "all")}
            options={[
              { label: "На подтверждении", value: "pending" },
              { label: "Проведено", value: "confirmed" },
              { label: "Отклонено", value: "rejected" },
              { label: "Все", value: "all" },
            ]}
          />
          <Input
            allowClear
            placeholder="Поиск по контрагенту или номеру"
            prefix={<Icon icon={Search01Icon} size={16} color={token.colorTextTertiary} />}
            style={{ width: 280 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Space>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }}>
          <Table
            rowKey="id"
            loading={isLoading}
            columns={columns}
            dataSource={rows}
            onRow={(r) => ({ onClick: () => setActive(r), style: { cursor: "pointer" } })}
            pagination={{ pageSize: 8, hideOnSinglePage: true }}
            locale={{ emptyText: <Empty description="Нет документов в этой категории" /> }}
            className="compact-table"
          />
        </motion.div>
      </Card>

      <Drawer
        width={520}
        open={!!active}
        onClose={() => setActive(null)}
        title={active ? `${active.docType} ${active.number}` : ""}
        styles={{ body: { paddingTop: 12 } }}
        footer={
          active && active.status === "pending" ? (
            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button
                danger
                loading={isSaving}
                icon={<Icon icon={Cancel01Icon} size={16} />}
                onClick={() => setStatus(active, "rejected")}
              >
                Отклонить
              </Button>
              <Button
                type="primary"
                loading={isSaving}
                icon={<Icon icon={CheckmarkBadge01Icon} size={16} />}
                onClick={() => setStatus(active, "confirmed")}
              >
                Подтвердить проводку
              </Button>
            </Space>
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
              <Space style={{ justifyContent: "space-between", width: "100%", marginBottom: 14 }}>
                <Tag bordered={false} color={statusMeta[active.status].color}>{statusMeta[active.status].label}</Tag>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {active.date}
                </Text>
              </Space>

              {/* Document processing timeline */}
              {(() => {
                const steps: TimelineStep[] = [
                  { title: "Распознано", desc: "Поля извлечены из скана/PDF – контрагент, сумма, дата и реквизиты.", done: true },
                  { title: "Коды подобраны", desc: "Автоматически определены КОСГУ, КБК, дебет и кредит проводки.", done: true },
                  {
                    title: "На проверке",
                    desc: "Бухгалтер проверяет черновик проводки и подтверждает или возвращает на уточнение.",
                    done: active.status === "confirmed",
                    current: active.status === "pending" || active.status === "rejected",
                    error: active.status === "rejected",
                    alert: true,
                  },
                  { title: "Проведено", desc: "Проводка подтверждена, запись в журнале операций, аудит зафиксирован.", done: active.status === "confirmed" },
                ];

                return (
                  <Card
                    size="small"
                    style={{ marginBottom: 18, borderRadius: 14, borderColor: token.colorBorderSecondary }}
                    styles={{ body: { padding: "14px 16px" } }}
                  >
                    <Text strong style={{ fontSize: 13, display: "block", marginBottom: 14 }}>
                      Этапы обработки документа
                    </Text>
                    <DocumentTimeline steps={steps} />
                  </Card>
                );
              })()}

              <Alert
                type={active.status === "pending" ? "info" : active.status === "confirmed" ? "success" : "warning"}
                style={{ marginBottom: 16, borderRadius: 12 }}
                message={
                  active.status === "pending"
                    ? "Система подготовила черновик проводки. Проверьте реквизиты и коды – после подтверждения запись попадёт в журнал операций."
                    : active.status === "confirmed"
                      ? "Проводка подтверждена: документ считается обработанным, запись сохранена в журнале аудита."
                      : "Документ возвращён на уточнение: проводка не создавалась."
                }
              />

              <Text type="secondary" style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Распознанные реквизиты документа
              </Text>
              <div style={{ marginTop: 8, marginBottom: 18 }}>
                {active.fields.map((f, idx) => (
                  <motion.div
                    key={f.name}
                    className="field-row"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 12px" }}
                  >
                    <div style={{ fontSize: 13, color: token.colorTextTertiary }}>{f.name}</div>
                    <Space size={8} align="center">
                      <Tag
                        bordered={false}
                        color={f.confidence >= 95 ? "green" : f.confidence >= 90 ? "blue" : "gold"}
                        style={{ borderRadius: 999, fontSize: 11, marginInlineEnd: 0 }}
                      >
                        {f.confidence}%
                      </Tag>
                      <div style={{ fontWeight: 600, textAlign: "right" }}>{f.value}</div>
                    </Space>
                  </motion.div>
                ))}
              </div>

              <Card
                size="small"
                style={{ background: token.colorFillQuaternary, borderRadius: 14 }}
                styles={{ body: { padding: 20 } }}
              >
                <Space style={{ marginBottom: 16 }} size={10}>
                  <div className="tile-icon" style={{ width: 36, height: 36, background: tint(accent.blue, 0.12) }}>
                    <Icon icon={Calculator01Icon} size={18} color={accent.blue} />
                  </div>
                  <Text strong style={{ fontSize: 15 }}>Черновик бухгалтерской проводки</Text>
                </Space>
                <Row gutter={[16, 16]}>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 13 }}>Дебет</Text>
                    <div style={{ fontWeight: 700, fontFamily: "monospace", fontSize: 15, marginTop: 4 }}>{active.debit}</div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 13 }}>Кредит</Text>
                    <div style={{ fontWeight: 700, fontFamily: "monospace", fontSize: 15, marginTop: 4 }}>{active.credit}</div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 13 }}>КОСГУ</Text>
                    <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>{active.kosgu}</div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary" style={{ fontSize: 13 }}>КБК</Text>
                    <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>{active.kbk}</div>
                  </Col>
                  <Col span={24}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderTop: `1px dashed ${token.colorBorder}`,
                        paddingTop: 14,
                        marginTop: 4,
                      }}
                    >
                      <Text style={{ fontSize: 14 }}>Сумма проводки</Text>
                      <Text strong style={{ fontSize: 20, color: accent.blue }}>
                        {active.amount.toLocaleString("ru-RU")} ₽
                      </Text>
                    </div>
                  </Col>
                </Row>

                {/* Quick actions */}
                <Space style={{ marginTop: 16, width: "100%" }} wrap>
                  <Button
                    size="small"
                    icon={<Icon icon={ArrowRight01Icon} size={14} />}
                    onClick={() => {
                      const text = `Проводка: Дт ${active.debit} / Кт ${active.credit}, сумма ${active.amount.toLocaleString("ru-RU")} ₽, КОСГУ ${active.kosgu}, КБК ${active.kbk}`;
                      navigator.clipboard?.writeText(text);
                      message.success("Проводка скопирована");
                    }}
                  >
                    Копировать проводку
                  </Button>
                  <Button
                    size="small"
                    icon={<Icon icon={ViewIcon} size={14} />}
                    onClick={() => setViewerDoc(active)}
                  >
                    Оригинал документа
                  </Button>
                </Space>
              </Card>

              <Card
                size="small"
                style={{ marginTop: 14, borderRadius: 14, borderColor: token.colorBorderSecondary }}
                styles={{ body: { padding: 14 } }}
              >
                <Space direction="vertical" size={8} style={{ width: "100%" }}>
                  <Text strong style={{ fontSize: 13 }}>Что произойдёт после подтверждения</Text>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Будет создана операция Дт {active.debit} / Кт {active.credit} на сумму {active.amount.toLocaleString("ru-RU")} ₽.
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Документ перейдёт из очереди «На подтверждении» в «Проведено».
                    </Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      В аудит запишется: пользователь, время, реквизиты и выбранные КОСГУ/КБК.
                    </Text>
                  </div>
                </Space>
              </Card>

              <Space style={{ marginTop: 14 }} align="start" size={8}>
                <Icon icon={CheckmarkCircle02Icon} size={16} color={token.colorSuccess} />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Проверки пройдены: дебет = кредит, КОСГУ существует, контрагент найден в справочнике.
                </Text>
              </Space>
            </motion.div>
          )}
        </AnimatePresence>
      </Drawer>

      <DocumentViewer
        open={!!viewerDoc}
        onClose={() => setViewerDoc(null)}
        docName={viewerDoc ? `${viewerDoc.docType}_${viewerDoc.number}.${extForDocType(viewerDoc.docType)}` : ""}
        docType={viewerDoc?.docType}
        docNumber={viewerDoc?.number}
      />
    </AnimatedPage>
  );
}

/** Подбираем формат оригинала под тип документа для реалистичного предпросмотра. */
function extForDocType(docType: AccountingDoc["docType"]): string {
  switch (docType) {
    case "Акт":
      return "docx";
    case "Табель":
      return "xlsx";
    default:
      return "pdf";
  }
}
