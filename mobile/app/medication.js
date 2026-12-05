import { useMemo, useRef } from "react"
import { Alert } from "react-native"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import * as Haptics from "expo-haptics"
import {
  Host,
  Form,
  Section,
  TextField,
  Picker,
  Toggle,
  DatePicker,
  Spacer,
  Label,
  LabeledContent,
  Button,
  Text,
  Image,
  HStack,
  VStack,
  ZStack,
  useNativeState,
} from "@expo/ui/swift-ui"
import {
  tag,
  pickerStyle,
  keyboardType,
  multilineTextAlignment,
  labelsHidden,
  tint,
  frame,
  background,
  shapes,
  onTapGesture,
  font,
  padding,
  accessibilityLabel,
  accessibilityAddTraits,
  listRowBackground,
  scrollContentBackground,
} from "@expo/ui/swift-ui/modifiers"
import { useMedicationForm } from "../hooks/useMedicationForm"
import {
  useMedications,
  useSaveMedication,
  useDeleteMedication,
} from "../lib/queries"
import {
  requestPermissions,
  hasNotificationPermission,
} from "../lib/notificationService"
import {
  isPresetSlot,
  slotMinutes,
  minutesToDate,
  formatClockTime,
  parseDateKey,
  toDateKey,
} from "../lib/schedule"
import { presetLabel, slotSymbol } from "../lib/format"
import { MED_COLORS, resolveMedColor, withAlpha } from "../theme/medColors"
import { ICONS, ICON_KEYS } from "../theme/icons"
import { useTheme } from "../theme"
import { t } from "../lib/i18n"

const FREQUENCY_PRESETS = {
  "1x Daily": ["Morning"],
  "2x Daily": ["Morning", "Night"],
  "3x Daily": ["Morning", "Noon", "Night"],
}

// Slots added as the dose count goes up, in this order.
const DEFAULT_SLOTS = ["Morning", "Noon", "Evening", "Night"]
const MAX_PRESET_COUNT = 4

/** Friendly name for a dose row: the preset's name, or the part of day. */
function doseName(slot) {
  if (isPresetSlot(slot)) return presetLabel(slot)
  const m = slotMinutes(slot)
  if (m < 11 * 60) return t("time.morning")
  if (m < 15 * 60) return t("time.noon")
  if (m < 20 * 60) return t("time.evening")
  return t("time.night")
}

const PILL_QUICK = ["1/4", "1/2", "1", "2", "3"]

const chunk = (arr, n) =>
  Array.from({ length: Math.ceil(arr.length / n) }, (_, i) =>
    arr.slice(i * n, i * n + n),
  )

/** Work out "1x Daily" etc. from a list of slots, or "Custom". */
function frequencyFor(times) {
  for (const [freq, preset] of Object.entries(FREQUENCY_PRESETS)) {
    if (
      preset.length === times.length &&
      preset.every((p, i) => p === times[i])
    ) {
      return freq
    }
  }
  return "Custom"
}

export default function MedicationScreen() {
  const { id } = useLocalSearchParams()
  const { data: meds, isLoading } = useMedications()
  const medication = useMemo(
    () => (id && meds ? meds.find((m) => String(m.id) === String(id)) : null),
    [id, meds],
  )
  // Native inputs take their initial value at mount, so wait for the data.
  if (id && (isLoading || !medication)) return null
  return <MedicationForm key={id ?? "new"} medication={medication} />
}

function MedicationForm({ medication }) {
  const router = useRouter()
  const { colors, scheme } = useTheme()

  const { form, update, updateConfig, isNew, getFinalDosage } =
    useMedicationForm(medication)
  const initial = useRef(JSON.stringify(form))
  const isDirty = JSON.stringify(form) !== initial.current

  const save = useSaveMedication()
  const remove = useDeleteMedication()

  // Native text field state (kept in sync with the form via onTextChange)
  const nameText = useNativeState(form.name)
  const amountText = useNativeState(form.dosageQuantity)
  const durationText = useNativeState(String(form.config.courseDuration ?? ""))

  const isCourse = form.type === "course"
  const rowBg = [listRowBackground(colors.surface)]
  const countOptions = [
    ...new Set([1, 2, 3, MAX_PRESET_COUNT, form.times.length]),
  ].sort((a, b) => a - b)
  // Show doses in time order; `index` is the stored position.
  const doseRows = form.times
    .map((slot, index) => ({ slot, index }))
    .sort((a, b) => slotMinutes(a.slot) - slotMinutes(b.slot))
  const unitKey = form.dosageUnit || "pill"

  // --- Actions -------------------------------------------------------------

  const handleSave = async () => {
    if (!form.name.trim()) {
      Alert.alert(t("alert.missingName"), t("alert.enterName"))
      return
    }
    if (isCourse && !form.config.courseDuration) {
      Alert.alert(t("alert.missingDuration"), t("alert.enterDuration"))
      return
    }
    const config = { ...form.config }
    if (isCourse && !config.startDate) config.startDate = toDateKey(new Date())

    try {
      await save.mutateAsync({
        ...medication,
        ...form,
        name: form.name.trim(),
        config,
        dosage: getFinalDosage(),
      })
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      router.back()
    } catch (err) {
      Alert.alert(t("alert.error"), err.message)
    }
  }

  const handleDelete = () => {
    Alert.alert(t("alert.deleteMedication"), t("alert.cannotUndo"), [
      { text: t("button.cancel"), style: "cancel" },
      {
        text: t("button.delete"),
        style: "destructive",
        onPress: async () => {
          try {
            await remove.mutateAsync(medication.id)
            router.back()
          } catch {
            Alert.alert(t("alert.error"), t("alert.failedDelete"))
          }
        },
      },
    ])
  }

  // Doses are stored in order; each index owns a history key, so rows are
  // only ever appended or removed (never reordered) and keys move with them.
  const keysFor = () => form.keys ?? medication?.keys ?? []

  const setCount = (n) => {
    const count = Number(n)
    const times = [...form.times]
    let keys = [...keysFor()]
    if (count > times.length) {
      const unused = DEFAULT_SLOTS.filter((d) => !times.includes(d))
      while (times.length < count) times.push(unused.shift() ?? "8:00 AM")
    } else {
      // Drop the latest doses first
      while (times.length > count) {
        let last = 0
        times.forEach((slot, i) => {
          if (slotMinutes(slot) >= slotMinutes(times[last])) last = i
        })
        times.splice(last, 1)
        keys.splice(last, 1)
      }
    }
    keys = keys.slice(0, times.length)
    update({ times, keys, frequency: frequencyFor(times) })
  }

  const setDoseTime = (index, date) => {
    const times = [...form.times]
    times[index] = formatClockTime(date)
    update({ times, frequency: frequencyFor(times) })
  }

  const setReminders = async (on) => {
    if (on && !(await hasNotificationPermission())) {
      const granted = await requestPermissions()
      if (!granted) {
        Alert.alert(
          t("alert.notificationsDisabled"),
          t("alert.enableNotifications"),
        )
        return
      }
    }
    update({ notificationEnabled: on })
  }

  // --- Render --------------------------------------------------------------

  const unitPicker = (options) => (
    <Picker
      label={t("form.unit")}
      selection={unitKey}
      onSelectionChange={(unit) => update({ dosageUnit: unit })}
      modifiers={[pickerStyle("menu"), ...(options || [])]}
    >
      {["pill", "mg", "ml"].map((u) => (
        <Text key={u} modifiers={[tag(u)]}>
          {t(`unit.${u}`)}
        </Text>
      ))}
    </Picker>
  )

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? t("form.newTitle") : t("form.editTitle"),
          gestureEnabled: !isDirty,
        }}
      />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="xmark"
          onPress={() => router.back()}
          accessibilityLabel={t("button.cancel")}
        />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="checkmark"
          variant="prominent"
          tintColor={colors.accent}
          disabled={save.isPending}
          onPress={handleSave}
          accessibilityLabel={t("button.save")}
        />
      </Stack.Toolbar>

      <Host style={{ flex: 1, backgroundColor: colors.background }}>
        <Form modifiers={[tint(colors.accent), scrollContentBackground("hidden")]}>
          {/* Name */}
          <Section modifiers={rowBg}>
            <TextField
              text={nameText}
              placeholder={t("form.namePlaceholder")}
              autoFocus={isNew}
              onTextChange={(name) => update({ name })}
              modifiers={[font({ textStyle: "headline" })]}
            />
          </Section>

          {/* Dose */}
          <Section modifiers={rowBg} title={t("form.dose")}>
            <LabeledContent label={t("form.amount")}>
              <TextField
                text={amountText}
                placeholder="1"
                onTextChange={(dosageQuantity) => update({ dosageQuantity })}
                modifiers={[
                  keyboardType("decimal-pad"),
                  multilineTextAlignment("trailing"),
                ]}
              />
            </LabeledContent>
            {unitPicker()}
            {unitKey === "pill" ? (
              <Picker
                selection={
                  PILL_QUICK.includes(form.dosageQuantity)
                    ? form.dosageQuantity
                    : null
                }
                onSelectionChange={(qty) => {
                  amountText.set(qty)
                  update({ dosageQuantity: qty })
                }}
                modifiers={[pickerStyle("segmented"), labelsHidden()]}
              >
                {PILL_QUICK.map((q) => (
                  <Text key={q} modifiers={[tag(q)]}>
                    {q}
                  </Text>
                ))}
              </Picker>
            ) : null}
          </Section>

          {/* Schedule: how many times a day, then one time per dose */}
          <Section modifiers={rowBg} title={t("form.schedule")}>
            <Picker
              label={t("form.frequency")}
              selection={String(form.times.length)}
              onSelectionChange={setCount}
              modifiers={[pickerStyle("menu")]}
            >
              {countOptions.map((n) => (
                <Text key={n} modifiers={[tag(String(n))]}>
                  {n === 1
                    ? t("form.onceDay")
                    : n === 2
                      ? t("form.twiceDay")
                      : t("schedule.timesPerDay", { count: n })}
                </Text>
              ))}
            </Picker>

            {doseRows.map(({ slot, index }) => (
              <HStack key={`dose-${index}`} spacing={12}>
                <Label
                  title={doseName(slot)}
                  systemImage={slotSymbol(slot, slotMinutes(slot))}
                />
                <Spacer />
                <DatePicker
                  title={doseName(slot)}
                  selection={minutesToDate(slotMinutes(slot))}
                  displayedComponents={["hourAndMinute"]}
                  onDateChange={(date) => setDoseTime(index, date)}
                  modifiers={[labelsHidden()]}
                />
              </HStack>
            ))}
          </Section>

          {/* Duration */}
          <Section modifiers={rowBg}
            title={t("form.duration")}
            footer={
              <Text>
                {isCourse ? t("form.durationFooterOn") : t("form.durationFooterOff")}
              </Text>
            }
          >
            <Toggle
              label={t("form.setDuration")}
              systemImage="calendar.badge.clock"
              isOn={isCourse}
              onIsOnChange={(on) =>
                update({
                  type: on ? "course" : "daily",
                  config: {
                    ...form.config,
                    startDate: form.config.startDate || toDateKey(new Date()),
                  },
                })
              }
            />
            {isCourse ? (
              <>
                <LabeledContent label={t("form.length")}>
                  <HStack spacing={8}>
                    <TextField
                      text={durationText}
                      placeholder={
                        form.config.durationMode === "quantity" ? "30" : "7"
                      }
                      onTextChange={(v) =>
                        updateConfig("courseDuration", v.replace(/[^\d]/g, ""))
                      }
                      modifiers={[
                        keyboardType("number-pad"),
                        multilineTextAlignment("trailing"),
                        frame({ minWidth: 40, maxWidth: 80 }),
                      ]}
                    />
                    <Picker
                      selection={
                        form.config.durationMode === "quantity" ? "quantity" : "days"
                      }
                      onSelectionChange={(mode) => updateConfig("durationMode", mode)}
                      modifiers={[pickerStyle("menu"), labelsHidden()]}
                    >
                      <Text modifiers={[tag("days")]}>{t("form.days")}</Text>
                      <Text modifiers={[tag("quantity")]}>
                        {t(`unit.${unitKey}s`)}
                      </Text>
                    </Picker>
                  </HStack>
                </LabeledContent>
                <DatePicker
                  title={t("form.startDate")}
                  selection={parseDateKey(form.config.startDate) || new Date()}
                  displayedComponents={["date"]}
                  onDateChange={(date) => updateConfig("startDate", toDateKey(date))}
                />
              </>
            ) : null}
          </Section>

          {/* Reminders */}
          <Section modifiers={rowBg}
            title={t("form.reminders")}
            footer={<Text>{t("form.remindersFooter")}</Text>}
          >
            <Toggle
              label={t("form.remindMe")}
              systemImage="bell.badge.fill"
              isOn={form.notificationEnabled}
              onIsOnChange={setReminders}
            />
          </Section>

          {/* Appearance */}
          <Section modifiers={rowBg} title={t("form.appearance")}>
            <VStack alignment="leading" spacing={14} modifiers={[padding({ vertical: 6 })]}>
              {chunk(MED_COLORS, 6).map((row, r) => (
                <HStack key={`colors-${r}`}>
                  {row.map((c) => {
                    const selected = form.color === c.light
                    const shown = resolveMedColor(c.light, scheme)
                    return (
                      <ZStack
                        key={c.id}
                        modifiers={[
                          frame({ maxWidth: 10000 }),
                          onTapGesture(() => {
                            Haptics.selectionAsync()
                            update({ color: c.light })
                          }),
                          accessibilityLabel(t(`color.${c.id}`)),
                          accessibilityAddTraits(selected ? ["isButton", "isSelected"] : ["isButton"]),
                        ]}
                      >
                        <Image systemName="circle.fill" size={32} color={shown} />
                        {selected ? (
                          <Image systemName="checkmark" size={14} color="#FFFFFF" />
                        ) : null}
                      </ZStack>
                    )
                  })}
                </HStack>
              ))}
            </VStack>
            <VStack alignment="leading" spacing={10} modifiers={[padding({ vertical: 6 })]}>
              {chunk(ICON_KEYS, 8).map((row, r) => (
                <HStack key={`icons-${r}`}>
                  {row.map((key) => {
                    const selected = form.icon === key
                    const tintColor = resolveMedColor(form.color, scheme)
                    return (
                      <Image
                        key={key}
                        systemName={ICONS[key]}
                        size={18}
                        color={selected ? tintColor : colors.secondaryLabel}
                        modifiers={[
                          frame({ width: 36, height: 36 }),
                          background(
                            selected ? withAlpha(tintColor, 0.18) : colors.fill,
                            shapes.roundedRectangle({
                              cornerRadius: 10,
                              roundedCornerStyle: "continuous",
                            }),
                          ),
                          frame({ maxWidth: 10000 }),
                          onTapGesture(() => {
                            Haptics.selectionAsync()
                            update({ icon: key })
                          }),
                          accessibilityLabel(t(`icon.${key}`)),
                        ]}
                      />
                    )
                  })}
                </HStack>
              ))}
            </VStack>
          </Section>

          {!isNew ? (
            <Section modifiers={rowBg}>
              <Button
                role="destructive"
                label={t("button.deleteMedication")}
                systemImage="trash"
                onPress={handleDelete}
              />
            </Section>
          ) : null}
        </Form>
      </Host>
    </>
  )
}
