import { View, Text, Image, StyleSheet } from "react-native"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import Constants from "expo-constants"
import GlassButton from "../components/GlassButton"
import SheetBody from "../components/SheetBody"
import { useTheme, Spacing, Type, MaxScale } from "../theme"
import { t } from "../lib/i18n"

export default function AboutSheet() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()

  return (
    <SheetBody style={[styles.container, { paddingBottom: insets.bottom + Spacing.lg }]}>
      <Image source={require("../assets/icon-1024.png")} style={styles.icon} />
      <Text maxFontSizeMultiplier={MaxScale.title} style={[Type.title1, styles.center, { color: colors.label }]}>
        {t("about.appName")}
      </Text>
      <Text style={[Type.subheadline, styles.center, { color: colors.secondaryLabel }]}>
        {t("about.versionLine", { version: Constants.expoConfig?.version ?? "" })}
      </Text>
      <Text style={[Type.body, styles.center, styles.desc, { color: colors.label }]}>
        {t("about.desc")}
      </Text>
      <Text style={[Type.subheadline, styles.center, { color: colors.secondaryLabel }]}>
        {t("about.madeWith")}
      </Text>
      <GlassButton
        label={t("button.close")}
        prominent={false}
        fullWidth
        onPress={() => router.back()}
        style={{ marginTop: Spacing.xxl }}
      />
    </SheetBody>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.xxxl,
    alignItems: "stretch",
  },
  icon: {
    width: 88,
    height: 88,
    borderRadius: 20,
    borderCurve: "continuous",
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  center: {
    textAlign: "center",
  },
  desc: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.xs,
  },
})
