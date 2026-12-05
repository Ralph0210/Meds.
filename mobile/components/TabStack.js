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
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.label },
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  )
}
