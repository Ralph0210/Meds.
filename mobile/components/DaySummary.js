import { View, Text, StyleSheet } from "react-native"
import { SymbolView } from "expo-symbols"
import ProgressRing from "./ProgressRing"
import { useTheme, Spacing, Radius, Type } from "../theme"
import { slotLabel } from "../lib/format"
import { t } from "../lib/i18n"

/**
 * Card at the top of Today: large completion ring plus a one-line status
 * ("2 of 5 taken", "All done", "Next: Night").
 */
export default function DaySummary({
  segments,
  taken,
  total,
  nextSlot,
  isToday,
  isFuture,
}) {
  const { colors } = useTheme()
  const allDone = total > 0 && taken === total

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
    detail = t("summary.allDoneDetail", { count: total })
    detailSymbol = "checkmark.seal.fill"
    detailColor = colors.success
  } else {
    title = t("summary.progress", { taken, total })
    if (isToday && nextSlot) {
      detail = t("summary.next", { slot: slotLabel(nextSlot) })
      detailSymbol = "clock.fill"
    } else {
      detail = t("summary.missed", { count: total - taken })
      detailSymbol = "exclamationmark.circle.fill"
    }
  }

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface }]}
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
            <Text style={[styles.ringText, { color: colors.label }]}>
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
            size={14}
            weight="semibold"
          />
          <Text
            style={[Type.subheadline, { color: detailColor, flexShrink: 1 }]}
            numberOfLines={2}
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
