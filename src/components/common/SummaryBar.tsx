import type { ReactNode } from "react";
import { theme as antdTheme } from "antd";

export type SummaryStat = {
  label: string;
  value: ReactNode;
};

/**
 * Компактная строка метрик: спокойные монохромные значения с подписями
 * и тонкими разделителями – дополнительная справочная информация, без цветовых акцентов.
 * Используется на рабочих страницах, чтобы не дублировать крупные KPI-карточки дашборда.
 */
export function SummaryBar({ stats }: { stats: SummaryStat[] }) {
  const { token } = antdTheme.useToken();
  return (
    <div
      className="summary-bar"
      style={{
        background: token.colorFillQuaternary,
        ["--summary-divider" as string]: token.colorBorderSecondary,
      }}
    >
      {stats.map((s) => (
        <div className="summary-item" key={s.label}>
          <span className="summary-value" style={{ color: token.colorText }}>
            {s.value}
          </span>
          <span className="summary-label" style={{ color: token.colorTextTertiary }}>
            {s.label}
          </span>
        </div>
      ))}
    </div>
  );
}
