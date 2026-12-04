import { Stack } from "expo-router"
import { useTheme } from "../theme"

/**
 * Native stack used inside each tab. The header is transparent and carries
 * only the toolbar buttons; TabPage draws the large title beside them.
 */
export default function TabStack() {
  const { colors } = useTheme()
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: false,
        headerTransparent: true,
        headerShadowVisible: false,
        // iOS 26+: content fades under the bar instead of a hard divider
        scrollEdgeEffects: { top: "soft" },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.label },
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  )
}
