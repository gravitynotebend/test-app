import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Badge, Button, Drawer, Empty, Segmented, Space, Tooltip, Typography, theme as antdTheme } from "antd";
import {
  CheckmarkCircle02Icon,
  InvoiceIcon,
  Mail01Icon,
  Notification03Icon,
  SecurityCheckIcon,
  SparklesIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/common/Icon";
import { useAccent, tint, type AccentName } from "@/theme";

const { Text } = Typography;

type NotifType = "mail" | "risk" | "doc" | "system";
type NotifGroup = "today" | "yesterday" | "earlier";

type Notif = {
  id: number;
  type: NotifType;
  title: string;
  desc: string;
  time: string;
  group: NotifGroup;
  read: boolean;
  to?: string;
};

// Единый синий акцент для всех уведомлений — цвет больше не кодирует тип, его
// различают по иконке (меньше когнитивной нагрузки). Исключение — «риск»: для
// него оставлен один сдержанный янтарный тон, чтобы аномалии было видно сразу.
const typeMeta: Record<NotifType, { icon: IconSvgElement; accent: AccentName }> = {
  mail: { icon: Mail01Icon, accent: "blue" },
  doc: { icon: InvoiceIcon, accent: "blue" },
  system: { icon: SparklesIcon, accent: "blue" },
  risk: { icon: SecurityCheckIcon, accent: "amber" },
};

const groupLabels: Record<NotifGroup, string> = {
  today: "Сегодня",
  yesterday: "Вчера",
  earlier: "Ранее",
};

const seedNotifications: Notif[] = [
  {
    id: 1,
    type: "mail",
    title: "Новое срочное письмо",
    desc: "Управление образования: отчёт по нацпроекту «Образование», срок ответа – 3 рабочих дня.",
    time: "12 мин назад",
    group: "today",
    read: false,
    to: "/docflow",
  },
  {
    id: 2,
    type: "doc",
    title: "Документы готовы к подтверждению",
    desc: "Распознано 8 новых счетов – черновики проводок и КОСГУ уже подготовлены.",
    time: "40 мин назад",
    group: "today",
    read: false,
    to: "/uchet",
  },
  {
    id: 3,
    type: "risk",
    title: "Превышение лимита ГСМ",
    desc: "Поликлиника №3: списание 1 640 л при лимите 1 500 л (+9,3%).",
    time: "1 ч назад",
    group: "today",
    read: false,
    to: "/control",
  },
  {
    id: 4,
    type: "system",
    title: "Отчёт сформирован",
    desc: "Риск-ориентированный отчёт за май готов к выгрузке в PDF.",
    time: "2 ч назад",
    group: "today",
    read: false,
    to: "/control",
  },
  {
    id: 5,
    type: "mail",
    title: "Ответ отправлен",
    desc: "Отдел культуры: план мероприятий ко Дню города направлен адресату.",
    time: "Вчера, 16:20",
    group: "yesterday",
    read: true,
    to: "/docflow",
  },
  {
    id: 6,
    type: "doc",
    title: "Проводка подтверждена",
    desc: "Документ № 1023 проведён в учёте и отправлен в реестр.",
    time: "Вчера, 11:05",
    group: "yesterday",
    read: true,
    to: "/uchet",
  },
  {
    id: 7,
    type: "system",
    title: "Обновление платформы",
    desc: "Добавлены тёмная тема и новые рабочие виджеты на странице «Обзор».",
    time: "14 мая",
    group: "earlier",
    read: true,
  },
];

export function NotificationsBell() {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<Notif[]>(seedNotifications);

  const unread = items.filter((n) => !n.read).length;

  const visible = filter === "unread" ? items.filter((n) => !n.read) : items;

  const grouped = useMemo(() => {
    const order: NotifGroup[] = ["today", "yesterday", "earlier"];
    return order
      .map((g) => ({ group: g, list: visible.filter((n) => n.group === g) }))
      .filter((g) => g.list.length > 0);
  }, [visible]);

  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, read: true })));

  const handleItem = (n: Notif) => {
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    if (n.to) {
      navigate(n.to);
      setOpen(false);
    }
  };

  return (
    <>
      <Badge count={unread} size="small" color={token.colorPrimary} offset={[-5, 4]}>
        <Tooltip title="Уведомления">
          <Button
            type="text"
            shape="circle"
            aria-label="Уведомления"
            icon={<Icon icon={Notification03Icon} size={20} />}
            onClick={() => setOpen(true)}
          />
        </Tooltip>
      </Badge>

      <Drawer
        title={
          <Space size={10} align="center">
            <span style={{ fontWeight: 600 }}>Уведомления</span>
            {unread > 0 && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: accent.blue,
                  background: tint(accent.blue, 0.14),
                  padding: "1px 8px",
                  borderRadius: 999,
                }}
              >
                {unread} новых
              </span>
            )}
          </Space>
        }
        placement="right"
        width={400}
        open={open}
        onClose={() => setOpen(false)}
        styles={{ body: { padding: 0, display: "flex", flexDirection: "column" } }}
        extra={
          <Tooltip title="Отметить все как прочитанные">
            <Button
              type="text"
              size="small"
              disabled={unread === 0}
              icon={<Icon icon={Tick02Icon} size={16} />}
              onClick={markAllRead}
            />
          </Tooltip>
        }
      >
        <div
          style={{
            padding: "12px 16px",
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <Segmented
            size="small"
            value={filter}
            onChange={(v) => setFilter(v as "all" | "unread")}
            options={[
              { label: "Все", value: "all" },
              { label: `Непрочитанные${unread ? ` (${unread})` : ""}`, value: "unread" },
            ]}
          />
          <Button type="link" size="small" disabled={unread === 0} onClick={markAllRead} style={{ paddingInline: 0 }}>
            Прочитать все
          </Button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "8px 8px 16px" }}>
          {grouped.length === 0 ? (
            <div style={{ padding: "56px 16px" }}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={filter === "unread" ? "Нет непрочитанных" : "Уведомлений нет"}
              />
            </div>
          ) : (
            grouped.map(({ group, list }) => (
              <div key={group} style={{ marginBottom: 8 }}>
                <div
                  style={{
                    padding: "8px 10px 4px",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: token.colorTextTertiary,
                  }}
                >
                  {groupLabels[group]}
                </div>

                <AnimatePresence initial={false}>
                  {list.map((n, idx) => {
                    const meta = typeMeta[n.type];
                    const color = accent[meta.accent];
                    return (
                      <motion.div
                        key={n.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                      >
                        <div
                          className="field-row"
                          onClick={() => handleItem(n)}
                          style={{
                            display: "flex",
                            gap: 12,
                            padding: "11px 10px",
                            marginBottom: 4,
                            cursor: "pointer",
                            background: n.read ? "transparent" : tint(color, 0.06),
                          }}
                        >
                          <div
                            className="tile-icon"
                            style={{ width: 38, height: 38, background: tint(color, 0.14), flex: "none" }}
                          >
                            <Icon icon={meta.icon} size={19} color={color} strokeWidth={2} />
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span
                                style={{
                                  fontWeight: 600,
                                  fontSize: 13.5,
                                  flex: 1,
                                  minWidth: 0,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {n.title}
                              </span>
                              {!n.read && (
                                <span
                                  style={{ width: 8, height: 8, borderRadius: 999, background: color, flex: "none" }}
                                />
                              )}
                            </div>
                            <Text
                              type="secondary"
                              style={{ fontSize: 12.5, display: "block", marginTop: 2, lineHeight: 1.4 }}
                            >
                              {n.desc}
                            </Text>
                            <div style={{ fontSize: 11, color: token.colorTextTertiary, marginTop: 4 }}>{n.time}</div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ))
          )}
        </div>

        <div
          style={{
            padding: "12px 16px",
            borderTop: `1px solid ${token.colorBorderSecondary}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <Icon icon={CheckmarkCircle02Icon} size={15} color={token.colorTextTertiary} />
          <Text type="secondary" style={{ fontSize: 12 }}>
            Вы в курсе всех событий учреждений
          </Text>
        </div>
      </Drawer>
    </>
  );
}
