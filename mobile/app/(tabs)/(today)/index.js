import { useCallback, useEffect, useMemo, useState } from "react"
import { View, Text, StyleSheet } from "react-native"
import { Stack, useRouter } from "expo-router"
import { SymbolView } from "expo-symbols"
import TabPage from "../../../components/TabPage"
import WeekStrip from "../../../components/WeekStrip"
import DaySummary from "../../../components/DaySummary"
import DoseRow from "../../../components/DoseRow"
import EmptyState from "../../../components/EmptyState"
import { ListSection } from "../../../components/List"
import { useAppStore } from "../../../store/useAppStore"
import {
  useMedications,
  useRecord,
  useToggleDose,
} from "../../../lib/queries"
import {
  SKIPPED,
  daysBetween,
  doseState,
  getDosesForDate,
  groupDosesBySlot,
  toDateKey,
} from "../../../lib/schedule"
import {
  relativeDayTitle,
  longDate,
  slotLabel,
  slotSymbol,
} from "../../../lib/format"
import { useTheme, useSymbolSize, Spacing, Type } from "../../../theme"
import { t } from "../../../lib/i18n"

export default function TodayScreen() {
  const router = useRouter()
  const { colors } = useTheme()
  const slotSymbolSize = useSymbolSize(18)
  const selectedDate = useAppStore((s) => s.selectedDate)
  const setSelectedDate = useAppStore((s) => s.setSelectedDate)
  const resetToToday = useAppStore((s) => s.resetToToday)

  const dateKey = toDateKey(selectedDate)
  const { data: meds = [], isLoading } = useMedications()
  const { data: record } = useRecord(dateKey)
  const toggle = useToggleDose(dateKey)

  const dayOffset = daysBetween(new Date(), selectedDate)
  const isToday = dayOffset === 0
  const isFuture = dayOffset > 0

  const doses = useMemo(
    () => getDosesForDate(meds, selectedDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meds, dateKey],
  )
  const groups = useMemo(() => groupDosesBySlot(doses), [doses])

  // Ticks each minute, so a dose turns "missed" once its time has passed.
  const now = useNow()
  const takenData = record?.data || {}
  const states = Object.fromEntries(
    doses.map((d) => [d.key, doseState(d, takenData, selectedDate, now)]),
  )
  const segments = doses.map((d) => ({ state: states[d.key] }))

  // First time slot with a dose still ahead (for "Next: Evening").
  const nextSlot = groups.find((g) =>
    g.doses.some((d) => states[d.key] === "pending"),
  )?.slot

  const onToggle = useCallback(
    (key, value) => toggle.mutate({ key, value }),
    [toggle],
  )
  const onSkip = useCallback(
    (key, skip) => toggle.mutate({ key, value: skip ? SKIPPED : false }),
    [toggle],
  )

  const addMedication = () => router.push("/medication")

  return (
    <>
      <Stack.Toolbar placement="right">
        {!isToday ? (
          <Stack.Toolbar.Button onPress={resetToToday}>
            {t("date.today")}
          </Stack.Toolbar.Button>
        ) : null}
        <Stack.Toolbar.Button
          icon="plus"
          onPress={addMedication}
          accessibilityLabel={t("button.addMedication")}
        />
      </Stack.Toolbar>

      <TabPage
        title={relativeDayTitle(selectedDate)}
        subtitle={longDate(selectedDate)}
        trailingSpace={isToday ? 76 : 168}
      >
        <WeekStrip
          meds={meds}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        <View style={{ height: Spacing.xl }} />

        {isLoading ? null : meds.length === 0 ? (
          <EmptyState
            symbol="pills"
            title={t("home.noMedsTitle")}
            description={t("home.noMedsDesc")}
            actionLabel={t("button.addMedication")}
            actionSymbol="plus"
            onAction={addMedication}
          />
        ) : doses.length === 0 ? (
          <EmptyState
            compact
            symbol="moon.zzz"
            title={t("home.emptyTitle")}
            description={t("home.emptyDesc")}
          />
        ) : (
          <>
            <DaySummary
              segments={segments}
              nextSlot={nextSlot}
              isToday={isToday}
              isFuture={isFuture}
            />
            {groups.map((group) => (
              <ListSection
                key={group.slot}
                separatorInset={68}
                header={
                  <View style={styles.slotHeader}>
                    <SymbolView
                      name={slotSymbol(group.slot, group.minutes)}
                      tintColor={colors.accent}
                      size={slotSymbolSize}
                      type="monochrome"
                    />
                    <Text
                      style={[Type.title3, { color: colors.label }]}
                      accessibilityRole="header"
                    >
                      {slotLabel(group.slot)}
                    </Text>
                  </View>
                }
              >
                {group.doses.map((dose) => (
                  <DoseRow
                    key={dose.key}
                    dose={dose}
                    date={selectedDate}
                    taken={states[dose.key] === "taken"}
                    skipped={states[dose.key] === "skipped"}
                    canToggle={!isFuture}
                    onToggle={onToggle}
                    onSkip={onSkip}
                  />
                ))}
                </ListSection>
            ))}
          </>
        )}
      </TabPage>
    </>
  )
}

/** The current time, refreshed every minute. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

const styles = StyleSheet.create({
  slotHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
})
