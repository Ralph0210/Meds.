import { memo } from "react"
import { View, Text, StyleSheet } from "react-native"
import MedIcon from "./MedIcon"
import CheckButton from "./CheckButton"
import { useTheme, Spacing, Type } from "../theme"
import { formatDosage, courseLabel } from "../lib/format"
import { t } from "../lib/i18n"

/** One dose of one medication: icon, name, dosage and the "taken" toggle. */
function DoseRow({ dose, date, taken, canToggle, onToggle }) {
  const { colors } = useTheme()
  const { med } = dose
  const subtitle = [formatDosage(med), courseLabel(med, date)]
    .filter(Boolean)
    .join(" · ")

  return (
    <View style={styles.row}>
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
      {canToggle ? (
        <CheckButton
          checked={taken}
          onToggle={(value) => onToggle(dose.key, value)}
          accessibilityLabel={med.name}
        />
      ) : null}
    </View>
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
  text: {
    flex: 1,
    gap: 2,
  },
})
