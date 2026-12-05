import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  useWindowDimensions,
} from "react-native"
import * as Haptics from "expo-haptics"
import ProgressRing from "./ProgressRing"
import { useTheme, Type, MaxScale } from "../theme"
import {
  addDays,
  daysBetween,
  getDaySegments,
  isSameDay,
  startOfDay,
  toDateKey,
} from "../lib/schedule"
import { weekdayInitials, dayAccessibilityLabel } from "../lib/format"
import { useRecords } from "../lib/queries"

const WEEKS_BACK = 26
const WEEKS_FORWARD = 4
const RING = 42

const startOfWeek = (date) => addDays(startOfDay(date), -startOfDay(date).getDay())

const DayCell = memo(function DayCell({
  date,
  selected,
  isToday,
  isFuture,
  segments,
  initial,
  onPress,
}) {
  const { colors } = useTheme()
  const numberColor = selected
    ? colors.onAccent
    : isToday
      ? colors.accent
      : isFuture
        ? colors.secondaryLabel
        : colors.label

  return (
    <Pressable
      onPress={() => onPress(date)}
      style={styles.day}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={dayAccessibilityLabel(date, segments)}
    >
      <Text
        style={[
          styles.initial,
          { color: isToday ? colors.accent : colors.secondaryLabel },
        ]}
        maxFontSizeMultiplier={MaxScale.inShape}
      >
        {initial}
      </Text>
      <View style={styles.ringWrap}>
        <ProgressRing segments={segments} size={RING} strokeWidth={3} />
        <View
          style={[
            styles.dayFill,
            selected && { backgroundColor: colors.accent },
          ]}
        >
          <Text
            style={[
              styles.dayNumber,
              { color: numberColor },
              (selected || isToday) && { fontWeight: "700" },
            ]}
            maxFontSizeMultiplier={MaxScale.inShape}
          >
            {date.getDate()}
          </Text>
        </View>
      </View>
    </Pressable>
  )
})

/**
 * Paged week view. Each day shows a completion ring; tapping selects it.
 */
export default function WeekStrip({ meds, selectedDate, onSelectDate }) {
  const { width } = useWindowDimensions()
  const listRef = useRef(null)
  const initials = useMemo(() => weekdayInitials(), [])
  const today = startOfDay(new Date())
  const todayKey = toDateKey(today)

  const weeks = useMemo(() => {
    const first = addDays(startOfWeek(new Date()), -7 * WEEKS_BACK)
    return Array.from({ length: WEEKS_BACK + WEEKS_FORWARD + 1 }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)),
    )
    // Rebuild when the calendar day changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey])

  const { data: records } = useRecords(
    toDateKey(weeks[0][0]),
    toDateKey(weeks[weeks.length - 1][6]),
  )

  const indexForDate = useCallback(
    (date) => {
      const idx = Math.floor(daysBetween(weeks[0][0], date) / 7)
      return idx >= 0 && idx < weeks.length ? idx : null
    },
    [weeks],
  )

  const [page, setPage] = useState(() => indexForDate(selectedDate) ?? WEEKS_BACK)

  // Follow external changes to the selected date (e.g. from History)
  useEffect(() => {
    const idx = indexForDate(selectedDate)
    if (idx != null && idx !== page) {
      listRef.current?.scrollToIndex({ index: idx, animated: true })
      setPage(idx)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, indexForDate])

  const handlePress = useCallback(
    (date) => {
      Haptics.selectionAsync()
      onSelectDate(date)
    },
    [onSelectDate],
  )

  const renderWeek = ({ item: days }) => (
    <View style={[styles.week, { width }]}>
      {days.map((date, i) => (
        <DayCell
          key={i}
          date={date}
          initial={initials[i]}
          selected={isSameDay(date, selectedDate)}
          isToday={isSameDay(date, today)}
          isFuture={date > today}
          segments={getDaySegments(meds, records?.[toDateKey(date)], date)}
          onPress={handlePress}
        />
      ))}
    </View>
  )

  return (
    <FlatList
      ref={listRef}
      data={weeks}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      keyExtractor={(w) => toDateKey(w[0])}
      renderItem={renderWeek}
      extraData={[selectedDate, records, meds]}
      initialScrollIndex={page}
      getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      initialNumToRender={1}
      windowSize={3}
      onMomentumScrollEnd={(e) => {
        const idx = Math.round(e.nativeEvent.contentOffset.x / width)
        if (idx === page) return
        setPage(idx)
        // Keep the same weekday selected when swiping weeks, like Calendar.
        const weekday = selectedDate.getDay()
        onSelectDate(weeks[idx][weekday])
      }}
      style={styles.list}
    />
  )
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 0,
  },
  week: {
    flexDirection: "row",
    paddingHorizontal: 12,
    justifyContent: "space-between",
  },
  day: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    minWidth: 44,
  },
  initial: {
    ...Type.caption,
    fontWeight: "600",
  },
  ringWrap: {
    width: RING,
    height: RING,
    alignItems: "center",
    justifyContent: "center",
  },
  dayFill: {
    position: "absolute",
    width: RING - 10,
    height: RING - 10,
    borderRadius: (RING - 10) / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNumber: {
    fontFamily: "ui-rounded",
    fontSize: 16,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
})
