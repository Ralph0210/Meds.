import { View, Text, StyleSheet } from "react-native"
import { SymbolView } from "expo-symbols"
import ProgressRing from "./ProgressRing"
import {
  useTheme,
  useStacked,
  useSymbolSize,
  Spacing,
  Radius,
  Type,
  MaxScale,
} from "../theme"
import { slotLabel } from "../lib/format"
import { t } from "../lib/i18n"

/**
 * Card at the top of Today: large completion ring plus a one-line status
 * ("2 of 5 taken", "All done", "Next: Evening"). Segments carry each dose's
 * state; skipped doses count as handled, missed ones don't.
 */
export default function DaySummary({ segments, nextSlot, isToday, isFuture }) {
  const { colors } = useTheme()
  // At the largest text sizes the ring sits above the words, not beside them.
  const stacked = useStacked()
  const detailSize = useSymbolSize(14)
  const count = (state) => segments.filter((s) => s.state === state).length
  const total = segments.length
  const taken = count("taken")
  const skipped = count("skipped")
  const allDone = total > 0 && taken + skipped === total

  let title
  let detail
  let detailSymbol
  let detailColor = colors.secondaryLabel

  if (isFuture) {
    title = t("summary.scheduled", { count: total })
    detail = t("summary.futureHint")
    detailSymbol = "calendar"
  } else if (allDone) {
    title = t("summary.allDone")
    detail = skipped
      ? t("summary.takenSkipped", { taken, skipped })
      : t("summary.allDoneDetail", { count: total })
    detailSymbol = "checkmark.seal.fill"
    detailColor = colors.success
  } else {
    title = t("summary.progress", { taken, total })
    if (isToday && nextSlot) {
      detail = t("summary.next", { slot: slotLabel(nextSlot) })
      detailSymbol = "clock.fill"
    } else {
      detail = t("summary.missed", { count: total - taken - skipped })
      detailSymbol = "exclamationmark.circle.fill"
    }
  }

  return (
    <View
      style={[
        styles.card,
        stacked && styles.cardStacked,
        { backgroundColor: colors.surface },
      ]}
      accessible
      accessibilityLabel={`${title}. ${detail}`}
    >
      <View style={styles.ring}>
        <ProgressRing segments={segments} size={64} strokeWidth={7} />
        <View style={styles.ringCenter}>
          {allDone ? (
            <SymbolView
              name="checkmark"
              tintColor={colors.success}
              size={24}
              weight="bold"
            />
          ) : (
            <Text
              style={[styles.ringText, { color: colors.label }]}
              maxFontSizeMultiplier={MaxScale.inShape}
            >
              {isFuture ? total : taken}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.text}>
        <Text style={[Type.title3, { color: colors.label }]}>{title}</Text>
        <View style={styles.detail}>
          <SymbolView
            name={detailSymbol}
            tintColor={detailColor}
            size={detailSize}
            weight="semibold"
          />
          <Text
            style={[Type.subheadline, { color: detailColor, flexShrink: 1 }]}
          >
            {detail}
          </Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xxl,
    padding: Spacing.lg,
    borderRadius: Radius.card,
    borderCurve: "continuous",
  },
  cardStacked: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  ring: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  ringText: {
    fontFamily: "ui-rounded",
    fontSize: 24,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  text: {
    flex: 1,
    gap: 4,
  },
  detail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
})
