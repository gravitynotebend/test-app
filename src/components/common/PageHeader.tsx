import type { ReactNode } from "react";
import { Typography, theme as antdTheme } from "antd";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/common/Icon";

const { Title, Text } = Typography;

type Props = {
  icon: IconSvgElement;
  color: string;
  title: string;
  subtitle: string;
  extra?: ReactNode;
};

/** Заголовок раздела: цветная иконка-плитка, название, описание и слот для метрик/действий справа. */
export function PageHeader({ icon, color, title, subtitle, extra }: Props) {
  const { token } = antdTheme.useToken();
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        marginBottom: 22,
      }}
    >
      <div className="page-head">
        <div className="page-head-icon" style={{ background: `${color}14` }}>
          <Icon icon={icon} size={23} color={color} strokeWidth={2} />
        </div>
        <div style={{ lineHeight: 1.3 }}>
          <Title level={3} style={{ margin: 0, letterSpacing: "-0.02em", fontSize: 22 }}>
            {title}
          </Title>
          <Text type="secondary" style={{ fontSize: 13.5, color: token.colorTextSecondary }}>
            {subtitle}
          </Text>
        </div>
      </div>
      {extra}
    </div>
  );
}
