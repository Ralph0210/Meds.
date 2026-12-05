import { memo } from "react"
import { View, Text, Pressable, StyleSheet } from "react-native"
import ProgressRing from "./ProgressRing"
import { useTheme, Type, MaxScale } from "../theme"
import { isSameDay, startOfDay } from "../lib/schedule"
import { weekdayInitials, dayAccessibilityLabel } from "../lib/format"

const RING = 38

const DayCell = memo(function DayCell({ day, segments, size, onPress }) {
  const { colors } = useTheme()
  const today = startOfDay(new Date())
  const isToday = isSameDay(day, today)
  const isFuture = day > today
  const showRing = !isFuture && segments.length > 0

  return (
    <Pressable
      onPress={() => onPress(day)}
      style={[styles.cell, { width: size, height: size + 6 }]}
      accessibilityRole="button"
      accessibilityLabel={dayAccessibilityLabel(day, segments)}
    >
      {({ pressed }) => (
        <View style={[styles.ringWrap, pressed && { opacity: 0.5 }]}>
          {showRing ? (
            <ProgressRing segments={segments} size={RING} strokeWidth={3} />
          ) : null}
          <View
            style={[
              styles.todayFill,
              isToday && { backgroundColor: colors.accentSoft },
            ]}
          >
            <Text
              style={[
                styles.dayNum,
                {
                  color: isToday
                    ? colors.accent
                    : isFuture
                      ? colors.tertiaryLabel
                      : colors.label,
                },
                isToday && { fontWeight: "700" },
              ]}
              maxFontSizeMultiplier={MaxScale.inShape}
            >
              {day.getDate()}
            </Text>
          </View>
        </View>
      )}
    </Pressable>
  )
})

/** Month grid. Each past day shows its segmented completion ring. */
export default function CalendarGrid({
  month,
  width,
  getSegments,
  onDayPress,
}) {
  const { colors } = useTheme()
  const year = month.getFullYear()
  const m = month.getMonth()
  const daysInMonth = new Date(year, m + 1, 0).getDate()
  const lead = new Date(year, m, 1).getDay()
  const size = Math.floor(width / 7)

  const cells = []
  for (let i = 0; i < lead; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, m, d))

  return (
    <View>
      <View style={styles.row}>
        {weekdayInitials().map((w, i) => (
          <Text
            key={i}
            style={[styles.weekday, { width: size, color: colors.secondaryLabel }]}
            maxFontSizeMultiplier={MaxScale.inShape}
          >
            {w}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((day, i) =>
          day ? (
            <DayCell
              key={i}
              day={day}
              size={size}
              segments={getSegments(day)}
              onPress={onDayPress}
            />
          ) : (
            <View key={i} style={{ width: size, height: size + 6 }} />
          ),
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    marginBottom: 4,
  },
  weekday: {
    ...Type.caption,
    fontWeight: "600",
    textAlign: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
  },
  ringWrap: {
    width: RING,
    height: RING,
    alignItems: "center",
    justifyContent: "center",
  },
  todayFill: {
    position: "absolute",
    width: RING - 8,
    height: RING - 8,
    borderRadius: (RING - 8) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNum: {
    fontFamily: "ui-rounded",
    fontSize: 16,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
})
