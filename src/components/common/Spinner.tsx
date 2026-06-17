import { motion } from "framer-motion";
import { theme as antdTheme } from "antd";

interface SpinnerProps {
  size?: number;
  color?: string;
  label?: string;
}

/**
 * Красивый спиннер загрузки с плавной анимацией.
 * Три точки пульсируют по очереди – визуально чище, чем вращающаяся иконка.
 */
export function Spinner({ size = 6, color, label }: SpinnerProps) {
  const { token } = antdTheme.useToken();
  const c = color ?? token.colorPrimary;

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.6 }}>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{ scale: [1, 1.5, 1], opacity: [0.4, 1, 0.4] }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              delay: i * 0.15,
              ease: "easeInOut",
            }}
            style={{
              width: size,
              height: size,
              borderRadius: "50%",
              background: c,
              display: "block",
            }}
          />
        ))}
      </span>
      {label && (
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>{label}</span>
      )}
    </span>
  );
}

/**
 * Круговой спиннер для оверлеев и полноразмерных блоков.
 */
export function CircleSpinner({ size = 28, color, strokeWidth = 3 }: { size?: number; color?: string; strokeWidth?: number }) {
  const { token } = antdTheme.useToken();
  const c = color ?? token.colorPrimary;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{ display: "block" }}
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={`${c}20`}
        strokeWidth={strokeWidth}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={c}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        animate={{
          strokeDashoffset: [circumference * 0.75, circumference * 0.15, circumference * 0.75],
        }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.svg>
  );
}
