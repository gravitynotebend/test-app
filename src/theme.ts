import { theme as antdTheme, type ThemeConfig } from "antd";

const fontFamily =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const shared = {
  borderRadius: 12,
  fontFamily,
  fontSize: 14,
  wireframe: false,
};

/**
 * Светлая тема для бухгалтерской рутины.
 * Спокойный сине-стальной акцент, мягкий тёплый фон вместо «слепящего» белого,
 * приглушённые статусные цвета и контраст текста на уровне WCAG AA.
 */
export const lightTheme: ThemeConfig = {
  algorithm: antdTheme.defaultAlgorithm,
  token: {
    ...shared,
    colorPrimary: "#2E5AAC",
    colorInfo: "#2E5AAC",
    colorLink: "#2E5AAC",
    colorSuccess: "#1F8A52",
    colorWarning: "#B87708",
    colorError: "#CF3A2E",
    colorTextHeading: "#1F2733",
    colorText: "#222B38",
    colorTextSecondary: "#59616F",
    colorTextTertiary: "#878E9B",
    colorBgLayout: "#F3F4F7",
    colorBgContainer: "#FFFFFF",
    colorBgElevated: "#FFFFFF",
    colorBorderSecondary: "#E8EAEF",
    colorBorder: "#DBDEE5",
    boxShadowTertiary: "0 1px 2px rgba(16,24,40,0.05)",
  },
  components: {
    Card: { borderRadiusLG: 16, boxShadowTertiary: "0 1px 2px rgba(16,24,40,0.05)" },
    Button: { controlHeight: 36, borderRadius: 10, paddingInline: 16, fontWeight: 500, primaryShadow: "none" },
    Table: { borderRadiusLG: 14, headerBg: "#FAFBFC", headerColor: "#59616F", rowHoverBg: "#F5F7FA", cellPaddingBlock: 14 },
    Segmented: {
      borderRadius: 9,
      itemSelectedBg: "#FFFFFF",
      itemSelectedColor: "#2E5AAC",
      trackBg: "#EDEFF4",
      itemColor: "#59616F",
      controlHeight: 36,
    },
    Select: { borderRadius: 10, controlHeight: 36 },
    Input: { borderRadius: 10, controlHeight: 36 },
    Tag: { borderRadiusSM: 8 },
    Drawer: { paddingLG: 24 },
  },
};

/**
 * Тёмная тема для рабочего пространства бухгалтера.
 * Мягкий сине-графитовый фон (не чистый чёрный) снижает усталость глаз,
 * приглушённый текст и спокойный синий акцент держат фокус на данных.
 */
export const darkTheme: ThemeConfig = {
  algorithm: antdTheme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: "#5E8BE0",
    colorInfo: "#5E8BE0",
    colorLink: "#7CA4EC",
    colorSuccess: "#46C288",
    colorWarning: "#E0A33A",
    colorError: "#EE7B73",
    colorTextHeading: "#EDF0F5",
    colorText: "#D5DAE3",
    colorTextSecondary: "#98A1B0",
    colorTextTertiary: "#69727F",
    colorBgLayout: "#14181F",
    colorBgContainer: "#1A1F28",
    colorBgElevated: "#222834",
    colorBgSpotlight: "#283041",
    colorBorder: "#2C3340",
    colorBorderSecondary: "#252B35",
    colorFillQuaternary: "rgba(255,255,255,0.03)",
    colorFillTertiary: "rgba(255,255,255,0.05)",
    boxShadowTertiary: "0 1px 2px rgba(0,0,0,0.4)",
  },
  components: {
    Card: { borderRadiusLG: 16, colorBgContainer: "#1A1F28", boxShadowTertiary: "0 1px 2px rgba(0,0,0,0.4)" },
    Button: { controlHeight: 36, borderRadius: 10, paddingInline: 16, fontWeight: 500, primaryShadow: "none" },
    Table: {
      borderRadiusLG: 14,
      headerBg: "#1E2530",
      headerColor: "#98A1B0",
      rowHoverBg: "#222834",
      cellPaddingBlock: 14,
      colorBgContainer: "#1A1F28",
    },
    Segmented: {
      borderRadius: 9,
      itemSelectedBg: "#2E3744",
      itemSelectedColor: "#EDF0F5",
      trackBg: "#12161D",
      itemColor: "#98A1B0",
      controlHeight: 36,
    },
    Select: { borderRadius: 10, controlHeight: 36, colorBgElevated: "#222834" },
    Input: { borderRadius: 10, controlHeight: 36 },
    Tag: { borderRadiusSM: 8 },
    Drawer: { paddingLG: 24, colorBgElevated: "#1A1F28" },
    Dropdown: { colorBgElevated: "#222834" },
  },
};

/**
 * Семантические акцентные цвета для дотов, иконок-плиток, графиков и т.п.
 * Подобраны под спокойную офисную палитру и контраст WCAG AA на своих поверхностях.
 * Тёмные варианты чуть светлее и менее насыщенные, чтобы не «слепить» на тёмном фоне.
 */
export type AccentName = "primary" | "blue" | "green" | "amber" | "red" | "violet" | "neutral";
export type AccentPalette = Record<AccentName, string>;

export const lightAccent: AccentPalette = {
  primary: "#2E5AAC",
  blue: "#2E5AAC",
  green: "#1F8A52",
  amber: "#B87708",
  red: "#CF3A2E",
  violet: "#5B53C9",
  neutral: "#6B7280",
};

export const darkAccent: AccentPalette = {
  primary: "#5E8BE0",
  blue: "#5E8BE0",
  green: "#46C288",
  amber: "#E0A33A",
  red: "#EE7B73",
  violet: "#9B93EE",
  neutral: "#8A93A3",
};

/** true, если переданный hex-цвет тёмный (относительная яркость < 0.5). */
function isDarkColor(hex: string): boolean {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance < 0.5;
}

/** Полупрозрачная подложка под иконку/чип на основе акцентного цвета. */
export function tint(hex: string, alpha = 0.14): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Возвращает акцентную палитру под текущую тему.
 * Тёмность определяется по фону контейнера, поэтому хук работает без проброса флага темы.
 */
export function useAccent(): AccentPalette {
  const { token } = antdTheme.useToken();
  return isDarkColor(token.colorBgContainer) ? darkAccent : lightAccent;
}
