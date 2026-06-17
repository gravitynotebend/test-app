import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";

type IconProps = {
  icon: IconSvgElement;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
};

/** Тонкая обёртка над Huge Icons для единообразного использования по всему приложению. */
export function Icon({ icon, size = 20, color, strokeWidth = 1.8, style }: IconProps) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      color={color ?? "currentColor"}
      strokeWidth={strokeWidth}
      style={style}
    />
  );
}
