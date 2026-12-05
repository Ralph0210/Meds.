import { useMemo, useState } from "react"
import { View, Text, StyleSheet, useWindowDimensions } from "react-native"
import { useRouter } from "expo-router"
import CalendarGrid from "../../../components/CalendarGrid"
import TabPage from "../../../components/TabPage"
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
import { useTheme, Spacing, Radius, Type } from "../../../theme"
import { t } from "../../../lib/i18n"

const CARD_MARGIN = Spacing.lg
const CARD_PADDING = Spacing.md
// Months drawn at first, and how many more each time the bottom comes near.
const FIRST_MONTHS = 3
const MORE_MONTHS = 6

/**
 * History: one card per month, newest first, back to the first month
 * anything was recorded. Older months load as the page scrolls.
 */
export default function HistoryScreen() {
  const router = useRouter()
  const { colors } = useTheme()
  const { width } = useWindowDimensions()
  const setSelectedDate = useAppStore((s) => s.setSelectedDate)
  const [shown, setShown] = useState(FIRST_MONTHS)

  const today = startOfDay(new Date())
  const { data: meds = [], isLoading } = useMedications()
  const { data: firstKey } = useFirstRecordDate()
  // Days before the first record were never tracked, so they get no ring.
  const firstDay = firstKey ? parseDateKey(firstKey) : today

  // Every month from this one back to the first recorded one.
  const months = useMemo(() => {
    const list = []
    let d = new Date(today.getFullYear(), today.getMonth(), 1)
    const stop = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1)
    do {
      list.push(d)
      d = new Date(d.getFullYear(), d.getMonth() - 1, 1)
    } while (d >= stop)
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toDateKey(today), toDateKey(firstDay)])

  const visible = months.slice(0, shown)
  const oldest = visible[visible.length - 1]
  const { data: records } = useRecords(
    toDateKey(oldest),
    toDateKey(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  )

  const openDay = (day) => {
    setSelectedDate(day)
    router.navigate("/")
  }

  const getSegments = (day) =>
    day < firstDay ? [] : getDaySegments(meds, records?.[toDateKey(day)], day)

  const gridWidth = width - CARD_MARGIN * 2 - CARD_PADDING * 2

  return (
    <TabPage
      title={t("tabs.history")}
      subtitle={
        firstKey
          ? t("history.since", { month: monthTitle(firstDay) })
          : t("history.hint")
      }
      trailingSpace={Spacing.lg}
      onNearEnd={
        shown < months.length
          ? () => setShown((n) => Math.min(n + MORE_MONTHS, months.length))
          : undefined
      }
    >
      {!isLoading && meds.length === 0 ? (
        <EmptyState
          compact
          symbol="calendar"
          title={t("history.emptyTitle")}
          description={t("history.emptyDesc")}
        />
      ) : null}

      {visible.map((month) => (
        <View
          key={toDateKey(month)}
          style={[styles.card, { backgroundColor: colors.surface }]}
        >
          <Text
            accessibilityRole="header"
            style={[Type.title3, styles.monthTitle, { color: colors.label }]}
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
      ))}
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
