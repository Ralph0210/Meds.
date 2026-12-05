import { useEffect, useMemo, useRef, useState } from "react"
import { View, Text, StyleSheet, useWindowDimensions } from "react-native"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import CalendarGrid from "../../../components/CalendarGrid"
import TabPage, { BAR_HEIGHT } from "../../../components/TabPage"
import EmptyState from "../../../components/EmptyState"
import { useAppStore } from "../../../store/useAppStore"
import {
  useFirstRecordDate,
  useMedications,
  useRecords,
} from "../../../lib/queries"
import {
  getDaySegments,
  parseDateKey,
  startOfDay,
  toDateKey,
} from "../../../lib/schedule"
import { monthTitle } from "../../../lib/format"
import { useTheme, Spacing, Radius, Type, MaxScale } from "../../../theme"
import { t } from "../../../lib/i18n"

const CARD_MARGIN = Spacing.lg
const CARD_PADDING = Spacing.md
// Months drawn at first (this one and earlier), and how many more load each
// time the top comes near.
const FIRST_MONTHS = 4
const MORE_MONTHS = 6
// Months shown after this one, empty until they arrive.
const FUTURE_MONTHS = 1
// Index of the first month card among the scroll content's children: the
// title row and subtitle come first. Keeps the view steady as months load.
const FIRST_CARD_INDEX = 2

/**
 * History: one card per month in calendar order, opening on this month with
 * the next one below. Earlier months, back to the first one with a record,
 * sit above and load as the page scrolls up.
 */
export default function HistoryScreen() {
  const router = useRouter()
  const { colors } = useTheme()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const setSelectedDate = useAppStore((s) => s.setSelectedDate)
  const [shown, setShown] = useState(FIRST_MONTHS)
  const [positioned, setPositioned] = useState(false)
  // Where this month's card sits in the scroll content, once laid out.
  const [currentY, setCurrentY] = useState(null)
  const scrollRef = useRef(null)

  const today = startOfDay(new Date())
  const { data: meds = [], isLoading } = useMedications()
  const { data: firstKey, isLoading: firstLoading } = useFirstRecordDate()
  // Days before the first record were never tracked, so they get no ring.
  const firstDay = firstKey ? parseDateKey(firstKey) : today

  // Every month from the first recorded one to this one, oldest first.
  const past = useMemo(() => {
    const list = []
    const stop = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1)
    let d = new Date(today.getFullYear(), today.getMonth(), 1)
    while (d >= stop) {
      list.unshift(d)
      d = new Date(d.getFullYear(), d.getMonth() - 1, 1)
    }
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toDateKey(today), toDateKey(firstDay)])

  const future = Array.from(
    { length: FUTURE_MONTHS },
    (_, i) => new Date(today.getFullYear(), today.getMonth() + 1 + i, 1),
  )
  const visible = [...past.slice(-shown), ...future]
  const currentKey = toDateKey(past[past.length - 1])
  const last = future[future.length - 1] ?? past[past.length - 1]
  const { data: records } = useRecords(
    toDateKey(visible[0]),
    toDateKey(new Date(last.getFullYear(), last.getMonth() + 1, 0)),
  )

  const openDay = (day) => {
    setSelectedDate(day)
    router.navigate("/")
  }

  const getSegments = (day) =>
    day < firstDay ? [] : getDaySegments(meds, records?.[toDateKey(day)], day)

  // Open with this month just under the bar, earlier months above. Months
  // are drawn only once the first record date is known (it decides which
  // come first), so the first measurement is the final one.
  useEffect(() => {
    if (positioned || currentY == null) return
    const y = currentY - (insets.top + BAR_HEIGHT + Spacing.sm)
    scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: false })
    setPositioned(true)
  }, [positioned, currentY, insets.top])

  const gridWidth = width - CARD_MARGIN * 2 - CARD_PADDING * 2

  return (
    <TabPage
      ref={scrollRef}
      title={t("tabs.history")}
      subtitle={
        firstKey
          ? t("history.since", { month: monthTitle(firstDay) })
          : t("history.hint")
      }
      trailingSpace={Spacing.lg}
      maintainVisibleContentPosition={{ minIndexForVisible: FIRST_CARD_INDEX }}
      contentContainerStyle={{ opacity: positioned ? 1 : 0 }}
      onNearTop={
        positioned && shown < past.length
          ? () => setShown((n) => Math.min(n + MORE_MONTHS, past.length))
          : undefined
      }
    >
      {firstLoading ? null : visible.map((month) => {
        const key = toDateKey(month)
        return (
          <View
            key={key}
            onLayout={
              key === currentKey
                ? (e) => setCurrentY(e.nativeEvent.layout.y)
                : undefined
            }
            style={[styles.card, { backgroundColor: colors.surface }]}
          >
            <Text
              accessibilityRole="header"
              style={[Type.title3, styles.monthTitle, { color: colors.label }]}
              maxFontSizeMultiplier={MaxScale.title}
            >
              {monthTitle(month)}
            </Text>
            <CalendarGrid
              month={month}
              width={gridWidth}
              getSegments={getSegments}
              onDayPress={openDay}
            />
          </View>
        )
      })}

      {!isLoading && meds.length === 0 ? (
        <EmptyState
          compact
          symbol="calendar"
          title={t("history.emptyTitle")}
          description={t("history.emptyDesc")}
        />
      ) : null}
    </TabPage>
  )
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: CARD_MARGIN,
    marginBottom: Spacing.lg,
    padding: CARD_PADDING,
    borderRadius: Radius.card,
    borderCurve: "continuous",
  },
  monthTitle: {
    paddingHorizontal: Spacing.xs,
    paddingTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
})
