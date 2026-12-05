import { View, Text, Pressable, StyleSheet, Linking } from "react-native"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { SymbolView } from "expo-symbols"
import GlassButton from "../components/GlassButton"
import SheetBody from "../components/SheetBody"
import { paletteTile } from "../theme/medColors"
import { useTheme, Spacing, Type, MaxScale } from "../theme"
import { t } from "../lib/i18n"

const POINTS = [
  { symbol: "iphone", title: "privacy.localStorage", desc: "privacy.localStorageDesc" },
  { symbol: "person.slash.fill", title: "privacy.noAccounts", desc: "privacy.noAccountsDesc" },
  { symbol: "eye.slash.fill", title: "privacy.noAnalytics", desc: "privacy.noAnalyticsDesc" },
  { symbol: "trash.fill", title: "privacy.yourData", desc: "privacy.yourDataDesc" },
]

export default function PrivacySheet() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { colors, scheme } = useTheme()
  const badge = paletteTile("green", scheme)

  return (
    <SheetBody style={[styles.container, { paddingBottom: insets.bottom + Spacing.lg }]}>
      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
        <SymbolView name="lock.shield.fill" tintColor={badge.fg} size={34} />
      </View>
      <Text maxFontSizeMultiplier={MaxScale.title} style={[Type.title1, styles.title, { color: colors.label }]}>
        {t("privacy.title")}
      </Text>

      <View style={styles.points}>
        {POINTS.map((p) => (
          <View key={p.title} style={styles.point}>
            <SymbolView
              name={p.symbol}
              tintColor={colors.accent}
              size={24}
              style={styles.pointIcon}
              resizeMode="scaleAspectFit"
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[Type.headline, { color: colors.label }]}>{t(p.title)}</Text>
              <Text style={[Type.subheadline, { color: colors.secondaryLabel }]}>
                {t(p.desc)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Pressable
        onPress={() => Linking.openURL("https://www.ralphchang.com/blog/meds-privacy")}
        style={styles.link}
        accessibilityRole="link"
        hitSlop={8}
      >
        <Text style={[Type.subheadline, { color: colors.accent, fontWeight: "600" }]}>
          {t("privacy.learnMore")}
        </Text>
        <SymbolView name="arrow.up.right" tintColor={colors.accent} size={12} weight="semibold" />
      </Pressable>

      <GlassButton label={t("button.gotIt")} fullWidth onPress={() => router.back()} />
    </SheetBody>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.xxxl,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: 16,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  title: {
    textAlign: "center",
    marginTop: Spacing.lg,
    marginBottom: Spacing.xxl,
  },
  points: {
    gap: Spacing.xl,
    marginBottom: Spacing.xxl,
  },
  point: {
    flexDirection: "row",
    gap: Spacing.lg,
    alignItems: "flex-start",
  },
  pointIcon: {
    width: 30,
    height: 30,
  },
  link: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginBottom: Spacing.lg,
  },
})
