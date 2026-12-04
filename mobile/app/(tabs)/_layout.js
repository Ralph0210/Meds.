import { NativeTabs } from "expo-router/native-tabs"
import { isLiquidGlassAvailable } from "expo-glass-effect"
import { useTheme } from "../../theme"
import { t } from "../../lib/i18n"

/**
 * System tab bar (UITabBarController). On iOS 26+ this is the floating
 * Liquid Glass bar that minimizes on scroll.
 *
 * Automatic content insets are off: TabPage places its large title beside
 * the header buttons and pads for the bars itself.
 */
export default function TabLayout() {
  const { colors } = useTheme()
  return (
    <NativeTabs
      tintColor={colors.accent}
      minimizeBehavior={isLiquidGlassAvailable() ? "onScrollDown" : undefined}
    >
      <NativeTabs.Trigger name="(today)" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon
          sf={{ default: "checkmark.circle", selected: "checkmark.circle.fill" }}
          md="check_circle"
        />
        <NativeTabs.Trigger.Label>{t("tabs.today")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        <NativeTabs.Trigger.Label>{t("tabs.history")}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="medications" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon
          sf={{ default: "pills", selected: "pills.fill" }}
          md="medication"
        />
        <NativeTabs.Trigger.Label>
          {t("tabs.medications")}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
