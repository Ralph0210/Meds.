import { useState } from "react"
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from "react-native"
import { Stack, useRouter } from "expo-router"
import * as Haptics from "expo-haptics"
import CalendarGrid from "../../../components/CalendarGrid"
import TabPage from "../../../components/TabPage"
import EmptyState from "../../../components/EmptyState"
import { useAppStore } from "../../../store/useAppStore"
import { useMedications, useRecords } from "../../../lib/queries"
import { getDaySegments, startOfDay, toDateKey } from "../../../lib/schedule"
import { monthTitle } from "../../../lib/format"
import { useTheme, Spacing, Radius, Type } from "../../../theme"
import { t } from "../../../lib/i18n"

const CARD_MARGIN = Spacing.lg
const CARD_PADDING = Spacing.md

export default function HistoryScreen() {
  const router = useRouter()
  const { colors } = useTheme()
  const { width } = useWindowDimensions()
  const setSelectedDate = useAppStore((s) => s.setSelectedDate)
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const today = startOfDay(new Date())
  const monthStart = month
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0)
  const isCurrentMonth =
    month.getFullYear() === today.getFullYear() &&
    month.getMonth() === today.getMonth()

  const { data: meds = [], isLoading } = useMedications()
  const { data: records } = useRecords(toDateKey(monthStart), toDateKey(monthEnd))

  const changeMonth = (delta) => {
    Haptics.selectionAsync()
    setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))
  }

  const openDay = (day) => {
    setSelectedDate(day)
    router.navigate("/")
  }

  const gridWidth = width - CARD_MARGIN * 2 - CARD_PADDING * 2

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="chevron.left"
          onPress={() => changeMonth(-1)}
          accessibilityLabel={t("history.previousMonth")}
        />
        <Stack.Toolbar.Button
          icon="chevron.right"
          onPress={() => changeMonth(1)}
          accessibilityLabel={t("history.nextMonth")}
        />
      </Stack.Toolbar>

      <TabPage title={t("tabs.history")} trailingSpace={120}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.monthHeader}>
            <Text style={[Type.title3, { color: colors.label }]}>
              {monthTitle(month)}
            </Text>
            {!isCurrentMonth ? (
              <Pressable
                hitSlop={8}
                onPress={() => {
                  Haptics.selectionAsync()
                  setMonth(new Date(today.getFullYear(), today.getMonth(), 1))
                }}
                style={[styles.todayPill, { backgroundColor: colors.accentSoft }]}
              >
                <Text style={[Type.subheadline, { color: colors.accent, fontWeight: "600" }]}>
                  {t("date.today")}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <CalendarGrid
            month={month}
            width={gridWidth}
            getSegments={(day) =>
              getDaySegments(meds, records?.[toDateKey(day)], day)
            }
            onDayPress={openDay}
          />
        </View>

        {!isLoading && meds.length === 0 ? (
          <EmptyState
            compact
            symbol="calendar"
            title={t("history.emptyTitle")}
            description={t("history.emptyDesc")}
          />
        ) : null}
      </TabPage>
    </>
  )
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: CARD_MARGIN,
    marginBottom: Spacing.xxl,
    padding: CARD_PADDING,
    borderRadius: Radius.card,
    borderCurve: "continuous",
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xs,
    paddingTop: Spacing.xs,
    marginBottom: Spacing.md,
    minHeight: 32,
  },
  todayPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
})
