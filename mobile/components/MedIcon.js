import { View } from "react-native"
import { SymbolView } from "expo-symbols"
import { useTheme } from "../theme"
import { resolveMedColor, withAlpha } from "../theme/medColors"
import { symbolForIcon } from "../theme/icons"

/** Rounded tile with the medication's SF Symbol, tinted by its color. */
export default function MedIcon({ icon, color, size = 40, dimmed = false }) {
  const { scheme } = useTheme()
  const tint = resolveMedColor(color, scheme)
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        borderCurve: "continuous",
        backgroundColor: withAlpha(tint, scheme === "dark" ? 0.22 : 0.14),
        alignItems: "center",
        justifyContent: "center",
        opacity: dimmed ? 0.5 : 1,
      }}
    >
      <SymbolView
        name={symbolForIcon(icon)}
        tintColor={tint}
        size={size * 0.52}
        weight="semibold"
        resizeMode="scaleAspectFit"
      />
    </View>
  )
}
