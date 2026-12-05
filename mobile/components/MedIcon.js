import { View } from "react-native"
import { SymbolView } from "expo-symbols"
import { useTheme } from "../theme"
import { medTile } from "../theme/medColors"
import { symbolForIcon } from "../theme/icons"

/** Pastel tile with the medication's SF Symbol in its color. */
export default function MedIcon({ icon, color, size = 40, dimmed = false }) {
  const { scheme } = useTheme()
  const { fg, bg } = medTile(color, scheme)
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        borderCurve: "continuous",
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
        opacity: dimmed ? 0.5 : 1,
      }}
    >
      <SymbolView
        name={symbolForIcon(icon)}
        tintColor={fg}
        size={size * 0.52}
        weight="semibold"
        resizeMode="scaleAspectFit"
      />
    </View>
  )
}
