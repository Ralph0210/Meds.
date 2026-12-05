import { memo, useRef } from "react"
import { View, Text, Pressable, StyleSheet } from "react-native"
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable"
import { SymbolView } from "expo-symbols"
import * as Haptics from "expo-haptics"
import MedIcon from "./MedIcon"
import CheckButton from "./CheckButton"
import { useTheme, Spacing, Type } from "../theme"
import { formatDosage, courseLabel } from "../lib/format"
import { t } from "../lib/i18n"

const ACTION_WIDTH = 88

/**
 * One dose of one medication: icon, name, dosage and the "taken" toggle.
 * Swipe left to skip it (or undo a skip). A skipped dose dims, says so and
 * shows a gray dash in its check; tapping that still marks it taken.
 */
function DoseRow({ dose, date, taken, skipped, canToggle, onToggle, onSkip }) {
  const { colors } = useTheme()
  const swipeable = useRef(null)
  const { med } = dose
  const subtitle = [
    formatDosage(med),
    courseLabel(med, date),
    skipped ? t("dose.skipped") : null,
  ]
    .filter(Boolean)
    .join(" · ")

  const row = (
    <View style={[styles.row, { backgroundColor: colors.surface }]}>
      <View style={[styles.content, skipped && styles.dimmed]}>
        <MedIcon icon={med.icon} color={med.color} size={40} />
        <View style={styles.text}>
          <Text
            style={[Type.headline, { color: colors.label }]}
            numberOfLines={1}
          >
            {med.name || t("manager.unnamedMedication")}
          </Text>
          {subtitle ? (
            <Text
              style={[Type.subheadline, { color: colors.secondaryLabel }]}
              numberOfLines={1}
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
          onToggle={(value) => onToggle(dose.key, value)}
          accessibilityLabel={
            skipped ? `${med.name}, ${t("dose.skipped")}` : med.name
          }
        />
      ) : null}
    </View>
  )

  if (!canToggle || taken) return row

  const renderActions = () => (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync()
        swipeable.current?.close()
        onSkip(dose.key, !skipped)
      }}
      accessibilityRole="button"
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
