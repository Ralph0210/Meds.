import { memo, useRef } from "react"
import { View, Text, Pressable, StyleSheet } from "react-native"
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable"
import { SymbolView } from "expo-symbols"
import * as Haptics from "expo-haptics"
import MedIcon from "./MedIcon"
import CheckButton from "./CheckButton"
import { useTheme, useStacked, useControlSize, Spacing, Type } from "../theme"
import { formatDosage, courseLabel, slotLabel } from "../lib/format"
import { t } from "../lib/i18n"

const ACTION_WIDTH = 88

/**
 * One dose of one medication: icon, name, dosage and the "taken" toggle.
 * Swipe left to skip it (or undo a skip). A skipped dose dims, says so and
 * shows a gray dash in its check; tapping that still marks it taken.
 *
 * VoiceOver reads the row as one element, the check: name, time, dosage and
 * state. Skip and undo are in its actions, since a swipe can't reach them.
 */
function DoseRow({ dose, date, taken, skipped, canToggle, onToggle, onSkip }) {
  const { colors } = useTheme()
  // At the largest text sizes names wrap instead of cutting off.
  const stacked = useStacked()
  const lines = stacked ? 0 : 1
  const iconSize = useControlSize(40)
  const checkSize = useControlSize(30)
  const swipeable = useRef(null)
  const { med } = dose
  const name = med.name || t("manager.unnamedMedication")
  const details = [
    formatDosage(med),
    courseLabel(med, date),
    skipped ? t("dose.skipped") : null,
  ].filter(Boolean)
  const subtitle = details.join(" · ")
  const spokenLabel = [name, slotLabel(dose.slot), ...details].join(", ")

  const canSkip = canToggle && !taken
  const toggleSkip = () => {
    Haptics.selectionAsync()
    swipeable.current?.close()
    onSkip(dose.key, !skipped)
  }

  const row = (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <View
        style={[
          styles.content,
          stacked && styles.contentStacked,
          skipped && styles.dimmed,
        ]}
        // With a check, the check speaks for the row; without one, this does.
        accessible={!canToggle}
        accessibilityLabel={canToggle ? undefined : spokenLabel}
        accessibilityElementsHidden={canToggle}
        importantForAccessibility={canToggle ? "no-hide-descendants" : "auto"}
      >
        <MedIcon icon={med.icon} color={med.color} size={iconSize} />
        <View style={[styles.text, stacked && styles.textStacked]}>
          <Text
            style={[Type.headline, { color: colors.label }]}
            numberOfLines={lines}
          >
            {name}
          </Text>
          {subtitle ? (
            <Text
              style={[Type.subheadline, { color: colors.secondaryLabel }]}
              numberOfLines={lines}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {canToggle ? (
        <CheckButton
          checked={taken}
          skipped={skipped}
          size={checkSize}
          onToggle={(value) => onToggle(dose.key, value)}
          accessibilityLabel={spokenLabel}
          accessibilityActions={
            canSkip
              ? [
                  {
                    name: "skip",
                    label: skipped ? t("dose.undoSkip") : t("dose.skip"),
                  },
                ]
              : undefined
          }
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === "skip") toggleSkip()
          }}
        />
      ) : null}
    </View>
  )

  if (!canSkip) return row

  const renderActions = () => (
    <Pressable
      onPress={toggleSkip}
      // VoiceOver gets this as an action on the check instead.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.action, { backgroundColor: colors.secondaryLabel }]}
    >
      <SymbolView
        name={skipped ? "arrow.uturn.backward" : "forward.end.fill"}
        tintColor={colors.background}
        size={18}
      />
      <Text style={[styles.actionText, { color: colors.background }]}>
        {skipped ? t("dose.undoSkip") : t("dose.skip")}
      </Text>
    </Pressable>
  )

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      friction={1.5}
      rightThreshold={ACTION_WIDTH / 2}
      overshootRight={false}
      renderRightActions={renderActions}
    >
      {row}
    </ReanimatedSwipeable>
  )
}

export default memo(DoseRow)

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 64,
  },
  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  contentStacked: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: Spacing.sm,
  },
  textStacked: {
    flexGrow: 0,
    flexBasis: "auto",
  },
  dimmed: {
    opacity: 0.45,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  action: {
    width: ACTION_WIDTH,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  actionText: {
    ...Type.footnote,
    fontWeight: "600",
  },
})
