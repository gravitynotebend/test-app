import { useState } from "react";
import { Typography, theme as antdTheme } from "antd";
import { AnimatePresence, motion } from "framer-motion";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/common/Icon";
import { useAccent, tint } from "@/theme";

const { Text } = Typography;

export interface TimelineStep {
  title: string;
  desc: string;
  done?: boolean;
  current?: boolean;
  error?: boolean;
  alert?: boolean;
}

const DOT = 28;

/**
 * Горизонтальный timeline этапов: пронумерованные точки соединены линиями,
 * под каждой – название. Описание этапа не показывается в самой ленте –
 * текущий этап раскрыт по умолчанию в панели снизу, при наведении на любой
 * этап панель плавно показывает его детали.
 */
export function DocumentTimeline({ steps }: { steps: TimelineStep[] }) {
  const { token } = antdTheme.useToken();
  const accent = useAccent();
  const currentIdx = steps.findIndex((s) => s.current);
  const expandedIdx = currentIdx >= 0 ? currentIdx : steps.length - 1;
  const [hovered, setHovered] = useState<number | null>(null);
  const detailIdx = hovered ?? expandedIdx;
  const detail = steps[detailIdx];

  const colorFor = (s: TimelineStep) =>
    s.error ? accent.red : s.done ? accent.green : s.current ? accent.blue : token.colorTextTertiary;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start" }}>
        {steps.map((step, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === steps.length - 1;
          const color = colorFor(step);
          const leftDone = idx > 0 && !!steps[idx - 1].done;
          const rightDone = !!step.done;
          const filled = !!(step.done || step.current || step.error);
          const isActiveDetail = idx === detailIdx;
          const showAlert = !!step.alert && (step.current || step.error);

          return (
            <div
              key={step.title}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              style={{ flex: 1, position: "relative", textAlign: "center", cursor: "default", minWidth: 0 }}
            >
              {!isFirst && (
                <span
                  style={{
                    position: "absolute",
                    top: DOT / 2 - 1,
                    left: 0,
                    width: "50%",
                    height: 2,
                    background: leftDone ? accent.green : token.colorBorderSecondary,
                  }}
                />
              )}
              {!isLast && (
                <span
                  style={{
                    position: "absolute",
                    top: DOT / 2 - 1,
                    right: 0,
                    width: "50%",
                    height: 2,
                    background: rightDone ? accent.green : token.colorBorderSecondary,
                  }}
                />
              )}

              <div
                style={{
                  position: "relative",
                  display: "inline-grid",
                  placeItems: "center",
                  width: DOT,
                  height: DOT,
                  zIndex: 1,
                }}
              >
                {step.current && (
                  <motion.span
                    initial={{ opacity: 0.45, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.9 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                    style={{ position: "absolute", inset: 0, borderRadius: "50%", background: color }}
                  />
                )}
                <div
                  style={{
                    width: DOT,
                    height: DOT,
                    borderRadius: "50%",
                    background: filled ? color : token.colorBgContainer,
                    border: `2px solid ${color}`,
                    display: "grid",
                    placeItems: "center",
                    color: filled ? "#fff" : token.colorTextTertiary,
                    fontSize: 12,
                    fontWeight: 600,
                    transition: "background 0.3s ease, border-color 0.3s ease",
                  }}
                >
                  {step.done ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : showAlert ? (
                    <Icon icon={Alert02Icon} size={14} color="#fff" />
                  ) : (
                    idx + 1
                  )}
                </div>
              </div>

              <div style={{ marginTop: 6, padding: "0 4px" }}>
                <Text
                  style={{
                    fontSize: 11.5,
                    lineHeight: 1.25,
                    display: "block",
                    fontWeight: isActiveDetail || step.current ? 600 : 400,
                    color: step.current
                      ? token.colorText
                      : step.done
                        ? token.colorTextSecondary
                        : token.colorTextTertiary,
                  }}
                >
                  {step.title}
                </Text>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 12, minHeight: 46 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={detailIdx}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            style={{
              borderRadius: 10,
              border: `1px solid ${tint(colorFor(detail), 0.35)}`,
              background: tint(colorFor(detail), 0.06),
              padding: "10px 12px",
            }}
          >
            <Text strong style={{ fontSize: 12, display: "block", marginBottom: 2, color: token.colorText }}>
              {detailIdx + 1}. {detail.title}
            </Text>
            <Text type="secondary" style={{ fontSize: 11.5, lineHeight: 1.4 }}>
              {detail.desc}
            </Text>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
