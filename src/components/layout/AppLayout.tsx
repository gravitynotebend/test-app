import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Avatar,
  Button,
  Card,
  Drawer,
  Dropdown,
  Grid,
  Layout,
  Radio,
  Select,
  Space,
  Tooltip,
  Typography,
  theme as antdTheme,
} from "antd";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BubbleChatIcon,
  Building03Icon,
  DashboardSquareIcon,
  InvoiceIcon,
  LayoutLeftIcon,
  LayoutTopIcon,
  Logout02Icon,
  Mail01Icon,
  Moon02Icon,
  SecurityCheckIcon,
  Settings02Icon,
  Sun03Icon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/common/Icon";
import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { useInstitution } from "@/contexts/InstitutionContext";
import { useAccent, tint, type AccentName } from "@/theme";

const { Header, Content, Sider } = Layout;
const { Text } = Typography;

type Props = {
  dark: boolean;
  onToggleTheme: () => void;
  layoutMode: "header" | "sidebar-left";
  onLayoutChange: (mode: "header" | "sidebar-left") => void;
};

type NavItem = { key: string; icon: IconSvgElement; label: string };

function MenuLabel({ icon, children }: { icon: IconSvgElement; children: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <Icon icon={icon} size={17} />
      <span>{children}</span>
    </span>
  );
}

const navItems: NavItem[] = [
  { key: "/", icon: DashboardSquareIcon, label: "Обзор" },
  { key: "/uchet", icon: InvoiceIcon, label: "Учёт" },
  { key: "/control", icon: SecurityCheckIcon, label: "Контроль" },
  { key: "/docflow", icon: Mail01Icon, label: "Документооборот" },
  { key: "/assistant", icon: BubbleChatIcon, label: "Ассистент" },
];

const spring = { type: "spring", stiffness: 420, damping: 34, mass: 0.7 } as const;

function HeaderNav({ selectedKey }: { selectedKey: string }) {
  const navigate = useNavigate();
  const { token } = antdTheme.useToken();
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <nav className="nav-tabs">
      {navItems.map((item) => {
        const active = item.key === selectedKey;
        const expanded = active || hovered === item.key;
        const fg = active ? token.colorPrimary : token.colorTextSecondary;
        const bg = active
          ? token.colorPrimaryBg
          : hovered === item.key
            ? token.colorFillTertiary
            : "transparent";
        return (
          <motion.button
            key={item.key}
            type="button"
            layout
            transition={spring}
            onClick={() => navigate(item.key)}
            onMouseEnter={() => setHovered(item.key)}
            onMouseLeave={() => setHovered(null)}
            className="nav-tab"
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            style={{ background: bg, color: fg }}
          >
            <motion.span layout style={{ display: "inline-flex" }}>
              <Icon icon={item.icon} size={21} strokeWidth={active ? 2 : 1.7} />
            </motion.span>
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.span
                  key="label"
                  className="nav-label"
                  initial={{ width: 0, opacity: 0, marginLeft: 0 }}
                  animate={{ width: "auto", opacity: 1, marginLeft: 8 }}
                  exit={{ width: 0, opacity: 0, marginLeft: 0 }}
                  transition={spring}
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </nav>
  );
}

function SidebarNav({
  selectedKey,
  expanded,
  onToggleExpand,
}: {
  selectedKey: string;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  const navigate = useNavigate();
  const { token } = antdTheme.useToken();

  return (
    <motion.div
      initial={{ opacity: 0, x: -40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: expanded ? "flex-start" : "center",
          gap: expanded ? 10 : 0,
          padding: expanded ? "16px 14px 12px" : "16px 6px 12px",
          marginBottom: 4,
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: token.colorPrimary,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            flexShrink: 0,
            cursor: "pointer",
          }}
          onClick={() => navigate("/")}
        >
          ЦБ
        </div>
        {expanded && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            transition={{ duration: 0.2 }}
            style={{ whiteSpace: "nowrap", overflow: "hidden", fontSize: 14, fontWeight: 700, color: token.colorText }}
          >
            ЦентрБаланс
          </motion.span>
        )}
      </div>

      {/* Nav items */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: expanded ? "0 10px" : "0 6px",
          gap: 4,
        }}
      >
        {navItems.map((item, idx) => {
          const active = item.key === selectedKey;
          return (
            <Tooltip key={item.key} title={!expanded ? item.label : undefined} placement="right">
              <motion.button
                type="button"
                onClick={() => navigate(item.key)}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.25, ease: "easeOut" }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: expanded ? "flex-start" : "center",
                  gap: expanded ? 12 : 0,
                  padding: expanded ? "10px 14px" : "10px 0",
                  borderRadius: 10,
                  border: "none",
                  cursor: "pointer",
                  background: active ? token.colorPrimaryBg : "transparent",
                  color: active ? token.colorPrimary : token.colorTextSecondary,
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  textAlign: "left",
                  transition: "background 0.15s",
                  width: "100%",
                  position: "relative",
                }}
              >
                <Icon icon={item.icon} size={20} strokeWidth={active ? 2 : 1.7} />
                {expanded && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    transition={{ duration: 0.2 }}
                    style={{ whiteSpace: "nowrap", overflow: "hidden" }}
                  >
                    {item.label}
                  </motion.span>
                )}
              </motion.button>
            </Tooltip>
          );
        })}
      </div>

      {/* Toggle button */}
      <div
        style={{
          padding: expanded ? "12px 10px" : "12px 6px",
          borderTop: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        {expanded ? (
          <motion.button
            type="button"
            onClick={onToggleExpand}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: "8px 14px",
              borderRadius: 10,
              border: `1px solid ${token.colorBorderSecondary}`,
              cursor: "pointer",
              background: "transparent",
              color: token.colorTextSecondary,
              fontSize: 13,
              fontWeight: 500,
              width: "100%",
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = token.colorFillTertiary)}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <Icon icon={ArrowLeft01Icon} size={18} />
            <span>Свернуть</span>
          </motion.button>
        ) : (
          <Tooltip title="Развернуть" placement="right">
            <Button
              type="text"
              shape="circle"
              icon={<Icon icon={ArrowRight01Icon} size={18} />}
              onClick={onToggleExpand}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}
            />
          </Tooltip>
        )}
      </div>
    </motion.div>
  );
}

function LayoutSettingsDrawer({
  open,
  onClose,
  mode,
  onChange,
  dark,
  onToggleTheme,
}: {
  open: boolean;
  onClose: () => void;
  mode: "header" | "sidebar-left";
  onChange: (m: "header" | "sidebar-left") => void;
  dark: boolean;
  onToggleTheme: () => void;
}) {
  const { token } = antdTheme.useToken();

  const layoutOptions = [
    { value: "header", label: "Навигация в шапке", icon: LayoutTopIcon, desc: "Классический вид – меню в верхней панели" },
    { value: "sidebar-left", label: "Сайдбар слева", icon: LayoutLeftIcon, desc: "Меню слева, больше места для таблиц" },
  ] as const;

  const themeOptions = [
    { value: false, label: "Светлая", icon: Sun03Icon },
    { value: true, label: "Тёмная", icon: Moon02Icon },
  ] as const;

  return (
    <Drawer title="Настройки" placement="right" width={340} onClose={onClose} open={open}>
      <Space direction="vertical" size={20} style={{ width: "100%" }}>
        <Space direction="vertical" size={10} style={{ width: "100%" }}>
          <Text type="secondary" style={{ fontSize: 12, fontWeight: 500 }}>
            Расположение меню
          </Text>
          <Radio.Group
            value={mode}
            onChange={(e) => onChange(e.target.value)}
            style={{ width: "100%" }}
          >
            <Space direction="vertical" size={10} style={{ width: "100%" }}>
              {layoutOptions.map((opt) => (
                <Card
                  key={opt.value}
                  size="small"
                  onClick={() => onChange(opt.value)}
                  style={{
                    cursor: "pointer",
                    borderColor: mode === opt.value ? token.colorPrimary : undefined,
                    background: mode === opt.value ? token.colorPrimaryBg : undefined,
                    borderRadius: 12,
                  }}
                >
                  <Radio value={opt.value} style={{ width: "100%" }}>
                    <Space size={10} align="center">
                      <Icon icon={opt.icon} size={20} color={mode === opt.value ? token.colorPrimary : token.colorTextSecondary} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{opt.label}</div>
                        <div style={{ fontSize: 11, color: token.colorTextTertiary }}>{opt.desc}</div>
                      </div>
                    </Space>
                  </Radio>
                </Card>
              ))}
            </Space>
          </Radio.Group>
        </Space>

        <Space direction="vertical" size={10} style={{ width: "100%" }}>
          <Text type="secondary" style={{ fontSize: 12, fontWeight: 500 }}>
            Тема оформления
          </Text>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {themeOptions.map((opt) => (
              <Card
                key={String(opt.value)}
                size="small"
                onClick={() => {
                  if (dark !== opt.value) onToggleTheme();
                }}
                style={{
                  cursor: "pointer",
                  borderColor: dark === opt.value ? token.colorPrimary : undefined,
                  background: dark === opt.value ? token.colorPrimaryBg : undefined,
                  borderRadius: 12,
                  padding: "8px 0",
                  textAlign: "center",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <Icon icon={opt.icon} size={24} color={dark === opt.value ? token.colorPrimary : token.colorTextSecondary} />
                  <span style={{ fontSize: 12, fontWeight: dark === opt.value ? 600 : 500, color: token.colorText }}>{opt.label}</span>
                </div>
              </Card>
            ))}
          </div>
        </Space>
      </Space>
    </Drawer>
  );
}

const pageMeta: Record<string, { title: string; subtitle: string; icon: IconSvgElement; accent: AccentName }> = {
  "/": { title: "Обзор", subtitle: "Централизованная бухгалтерия", icon: DashboardSquareIcon, accent: "blue" },
  "/uchet": { title: "Учёт", subtitle: "Очередь подтверждения", icon: InvoiceIcon, accent: "blue" },
  "/control": { title: "Контроль", subtitle: "Риск-ориентированный подход", icon: SecurityCheckIcon, accent: "red" },
  "/docflow": { title: "Документооборот", subtitle: "Органы власти", icon: Mail01Icon, accent: "violet" },
  "/assistant": { title: "Ассистент", subtitle: "AI-помощник бухгалтера", icon: BubbleChatIcon, accent: "blue" },
};

export function AppLayout({ dark, onToggleTheme, layoutMode, onLayoutChange }: Props) {
  const location = useLocation();
  const screens = Grid.useBreakpoint();
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const { institutions, selectedId, setSelectedId, selected } = useInstitution();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    const saved = localStorage.getItem("gosuchet-sidebar-expanded");
    return saved === null ? false : saved === "true";
  });

  useEffect(() => {
    localStorage.setItem("gosuchet-sidebar-expanded", String(sidebarExpanded));
  }, [sidebarExpanded]);

  const selectedKey = "/" + (location.pathname.split("/")[1] ?? "");
  const sidebarMode = layoutMode === "sidebar-left";
  const sidebarWidth = sidebarExpanded ? 210 : 64;
  const page = pageMeta[selectedKey] ?? pageMeta["/"];
  const pageColor = accent[page.accent];

  const sider = (
    <AnimatePresence>
      {sidebarMode && (
        <motion.div
          key="sidebar"
          initial={{ opacity: 0, width: 0 }}
          animate={{ opacity: 1, width: sidebarWidth }}
          exit={{ opacity: 0, width: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          style={{
            overflow: "hidden",
            flexShrink: 0,
            position: "sticky",
            top: 0,
            alignSelf: "flex-start",
            height: "100vh",
            zIndex: 30,
          }}
        >
          <Sider
            width={sidebarWidth}
            style={{
              height: "100vh",
              background: dark ? "rgba(26,31,40,0.82)" : "rgba(255,255,255,0.8)",
              borderRight: `1px solid ${token.colorBorderSecondary}`,
              backdropFilter: "saturate(180%) blur(20px)",
              WebkitBackdropFilter: "saturate(180%) blur(20px)",
            }}
          >
            <SidebarNav
              selectedKey={selectedKey}
              expanded={sidebarExpanded}
              onToggleExpand={() => setSidebarExpanded((v) => !v)}
            />
          </Sider>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <Layout style={{ minHeight: "100vh" }}>
        {sider}
        <Layout>
          <Header
            className="app-header"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "0 18px",
              height: 60,
              lineHeight: "normal",
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
              background: dark ? "rgba(26,31,40,0.82)" : "rgba(255,255,255,0.8)",
            }}
          >
            <AnimatePresence mode="wait">
              {sidebarMode ? (
                <motion.div
                  key="page-info"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    flexShrink: 0,
                    marginLeft: screens.md ? 10 : -4, // 18px padding + 10px margin = 28px (matches content). On mobile 18px - 4px = 14px.
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: tint(pageColor, 0.14),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon icon={page.icon} size={18} color={pageColor} />
                  </div>
                  <div style={{ lineHeight: 1.3 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{page.title}</div>
                    <div style={{ fontSize: 11, color: token.colorTextSecondary }}>{page.subtitle}</div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="header-nav"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -80 }}
                  transition={{ duration: 0.3, ease: "easeIn" }}
                  style={{ display: "flex", alignItems: "center", gap: 12 }}
                >
                  <HeaderNav selectedKey={selectedKey} />
                </motion.div>
              )}
            </AnimatePresence>

            <div style={{ flex: 1 }} />

            <Space size={8} align="center">
              {screens.sm && <Icon icon={Building03Icon} size={18} color={token.colorTextTertiary} />}
              <Select
                value={selectedId}
                onChange={setSelectedId}
                variant="filled"
                style={{ minWidth: screens.md ? 230 : 130 }}
                popupMatchSelectWidth={300}
                options={[
                  { value: "all", label: `Все учреждения (${institutions.length})` },
                  ...institutions.map((i) => ({ value: i.id, label: i.shortName })),
                ]}
              />
            </Space>

            <NotificationsBell />

            <Tooltip title="Настройки">
              <Button
                type="text"
                shape="circle"
                icon={<Icon icon={Settings02Icon} size={20} />}
                onClick={() => setSettingsOpen(true)}
              />
            </Tooltip>

            <Dropdown
              trigger={["click"]}
              menu={{
                items: [
                  { key: "p", label: <MenuLabel icon={UserCircleIcon}>Профиль бухгалтера</MenuLabel> },
                  { key: "s", label: <MenuLabel icon={Settings02Icon}>Настройки</MenuLabel> },
                  { type: "divider" },
                  { key: "out", label: <MenuLabel icon={Logout02Icon}>Выйти</MenuLabel> },
                ],
              }}
            >
              <Space style={{ cursor: "pointer", paddingLeft: 2 }} size={8} align="center">
                <Avatar style={{ background: token.colorPrimary, verticalAlign: "middle" }}>АБ</Avatar>
                {screens.lg && (
                  <div style={{ lineHeight: 1.2 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>Анна Бухгалтерова</div>
                    <div style={{ fontSize: 11, color: token.colorTextSecondary }}>
                      {selected ? selected.shortName : "Главный бухгалтер ЦБ"}
                    </div>
                  </div>
                )}
              </Space>
            </Dropdown>
          </Header>

          <Content style={{ padding: screens.md ? "24px 28px 40px" : "16px 14px 32px" }}>
            <AnimatePresence mode="wait">
              <motion.div key={location.pathname}>
                <Outlet context={{ layoutMode }} />
              </motion.div>
            </AnimatePresence>
          </Content>
        </Layout>
      </Layout>

      <LayoutSettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={layoutMode}
        onChange={(m) => {
          onLayoutChange(m);
          setSettingsOpen(false);
        }}
        dark={dark}
        onToggleTheme={onToggleTheme}
      />
    </>
  );
}
