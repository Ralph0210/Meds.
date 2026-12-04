import { useCallback, useMemo } from "react"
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
  daysBetween,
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
import { useTheme, Spacing, Type } from "../../../theme"
import { t } from "../../../lib/i18n"

export default function TodayScreen() {
  const router = useRouter()
  const { colors } = useTheme()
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

  const takenData = record?.data || {}
  const segments = doses.map((d) => ({
    completed: takenData[d.key] === true,
  }))
  const taken = segments.filter((s) => s.completed).length

  // Next untaken time slot (for "Next: Night")
  const nextSlot = groups.find((g) =>
    g.doses.some((d) => takenData[d.key] !== true),
  )?.slot

  const onToggle = useCallback(
    (key, value) => toggle.mutate({ key, value }),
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
        trailingSpace={isToday ? 76 : 168}
      >
        <Text style={[styles.date, { color: colors.secondaryLabel }]}>
          {longDate(selectedDate)}
        </Text>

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
              taken={taken}
              total={doses.length}
              nextSlot={nextSlot}
              isToday={isToday}
              isFuture={isFuture}
            />
            {groups.map((group) => {
              const done = group.doses.every((d) => takenData[d.key] === true)
              return (
                <ListSection
                  key={group.slot}
                  separatorInset={68}
                  header={
                    <View style={styles.slotHeader}>
                      <SymbolView
                        name={slotSymbol(group.slot, group.minutes)}
                        tintColor={colors.accent}
                        size={18}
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
                  headerAccessory={
                    done && !isFuture ? (
                      <SymbolView
                        name="checkmark.circle.fill"
                        tintColor={colors.success}
                        size={20}
                      />
                    ) : null
                  }
                >
                  {group.doses.map((dose) => (
                    <DoseRow
                      key={dose.key}
                      dose={dose}
                      date={selectedDate}
                      taken={takenData[dose.key] === true}
                      canToggle={!isFuture}
                      onToggle={onToggle}
                    />
                  ))}
                </ListSection>
              )
            })}
          </>
        )}
      </TabPage>
    </>
  )
}

const styles = StyleSheet.create({
  date: {
    ...Type.subheadline,
    fontWeight: "500",
    paddingHorizontal: Spacing.lg + 2,
    marginBottom: Spacing.md,
  },
  slotHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
})
