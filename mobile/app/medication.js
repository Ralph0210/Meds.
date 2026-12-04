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
  buttonStyle,
  labelStyle,
  foregroundStyle,
  font,
  padding,
  accessibilityLabel,
  accessibilityAddTraits,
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
  PRESET_SLOTS,
  isPresetSlot,
  slotMinutes,
  minutesToDate,
  formatClockTime,
  parseClockTime,
  parseDateKey,
  toDateKey,
} from "../lib/schedule"
import { presetLabel, slotLabel } from "../lib/format"
import { MED_COLORS, resolveMedColor, withAlpha } from "../theme/medColors"
import { ICONS, ICON_KEYS } from "../theme/icons"
import { useTheme } from "../theme"
import { t } from "../lib/i18n"

const SPECIFIC_TIME = "__time"

const FREQUENCY_PRESETS = {
  "1x Daily": ["Morning"],
  "2x Daily": ["Morning", "Night"],
  "3x Daily": ["Morning", "Noon", "Night"],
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

  const setTimes = (times) => update({ times, frequency: frequencyFor(times) })

  const setFrequency = (freq) => {
    const type = isCourse ? "course" : "daily"
    if (freq === "Custom") {
      update({ type, frequency: "Custom" })
    } else {
      update({ type, frequency: freq, times: FREQUENCY_PRESETS[freq] })
    }
  }

  const setSlot = (index, value) => {
    const times = [...form.times]
    times[index] = value === SPECIFIC_TIME ? "8:00 AM" : value
    update({ times })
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

  const reminderDate = (slot) => {
    const custom = parseClockTime(form.notificationTimes?.[slot])
    return minutesToDate(custom ?? slotMinutes(slot))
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

      <Host style={{ flex: 1 }}>
        <Form modifiers={[tint(colors.accent)]}>
          {/* Name */}
          <Section>
            <TextField
              text={nameText}
              placeholder={t("form.namePlaceholder")}
              autoFocus={isNew}
              onTextChange={(name) => update({ name })}
              modifiers={[font({ textStyle: "headline" })]}
            />
          </Section>

          {/* Dose */}
          <Section title={t("form.dose")}>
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

          {/* Schedule */}
          <Section title={t("form.schedule")}>
            <Picker
              label={t("form.frequency")}
              selection={form.frequency in FREQUENCY_PRESETS ? form.frequency : "Custom"}
              onSelectionChange={setFrequency}
              modifiers={[pickerStyle("menu")]}
            >
              <Text modifiers={[tag("1x Daily")]}>{t("form.onceDay")}</Text>
              <Text modifiers={[tag("2x Daily")]}>{t("form.twiceDay")}</Text>
              <Text modifiers={[tag("3x Daily")]}>{t("form.threeDay")}</Text>
              <Text modifiers={[tag("Custom")]}>{t("form.customSchedule")}</Text>
            </Picker>

            {form.times.map((slot, index) => {
              const preset = isPresetSlot(slot)
              const label =
                form.times.length > 1
                  ? t("form.doseN", { n: index + 1 })
                  : t("form.timeOfDay")
              const canRemove = form.frequency === "Custom" && form.times.length > 1
              return (
                <VStack key={`slot-${index}`} alignment="leading" spacing={8}>
                  <HStack spacing={12}>
                    <Picker
                      label={label}
                      selection={preset ? slot : SPECIFIC_TIME}
                      onSelectionChange={(v) => setSlot(index, v)}
                      modifiers={[pickerStyle("menu")]}
                    >
                      {PRESET_SLOTS.map((p) => (
                        <Text key={p} modifiers={[tag(p)]}>
                          {presetLabel(p)}
                        </Text>
                      ))}
                      <Text modifiers={[tag(SPECIFIC_TIME)]}>
                        {t("form.specificTime")}
                      </Text>
                    </Picker>
                    {canRemove ? (
                      <Button
                        systemImage="minus.circle.fill"
                        label={t("form.removeTime")}
                        role="destructive"
                        onPress={() =>
                          setTimes(form.times.filter((_, i) => i !== index))
                        }
                        modifiers={[
                          buttonStyle("borderless"),
                          labelStyle("iconOnly"),
                          foregroundStyle(colors.danger),
                        ]}
                      />
                    ) : null}
                  </HStack>
                  {!preset ? (
                    <DatePicker
                      title={t("form.at")}
                      selection={minutesToDate(slotMinutes(slot))}
                      displayedComponents={["hourAndMinute"]}
                      onDateChange={(date) => setSlot(index, formatClockTime(date))}
                    />
                  ) : null}
                </VStack>
              )
            })}

            {form.frequency === "Custom" ? (
              <Button
                systemImage="plus.circle.fill"
                label={t("form.addTime")}
                onPress={() => setTimes([...form.times, "8:00 AM"])}
              />
            ) : null}
          </Section>

          {/* Duration */}
          <Section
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
          <Section
            title={t("form.reminders")}
            footer={<Text>{t("form.remindersFooter")}</Text>}
          >
            <Toggle
              label={t("form.remindMe")}
              systemImage="bell.badge.fill"
              isOn={form.notificationEnabled}
              onIsOnChange={setReminders}
            />
            {form.notificationEnabled
              ? form.times.map((slot) => (
                  <DatePicker
                    key={`reminder-${slot}`}
                    title={slotLabel(slot)}
                    selection={reminderDate(slot)}
                    displayedComponents={["hourAndMinute"]}
                    onDateChange={(date) =>
                      update({
                        notificationTimes: {
                          ...form.notificationTimes,
                          [slot]: formatClockTime(date),
                        },
                      })
                    }
                  />
                ))
              : null}
          </Section>

          {/* Appearance */}
          <Section title={t("form.appearance")}>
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
            <Section>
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
