import { useRef, useState } from "react"
import {
  View,
  Text,
  Image,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native"
import { router } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { LinearGradient } from "expo-linear-gradient"
import { SymbolView } from "expo-symbols"
import * as Haptics from "expo-haptics"
import GlassButton from "../components/GlassButton"
import { useOnboarding } from "../hooks/useOnboarding"
import { useTheme, useControlSize, Spacing, Type, MaxScale } from "../theme"
import { t } from "../lib/i18n"

const SLIDES = [
  { id: "welcome", hero: "icon", title: "onboarding.slide1Title", body: "onboarding.slide1Body", button: "onboarding.slide1Button" },
  {
    id: "how",
    hero: "checklist",
    title: "onboarding.slide2Title",
    button: "onboarding.slide2Button",
    steps: [
      { symbol: "plus.circle.fill", text: "onboarding.slide2Step1" },
      { symbol: "checkmark.circle.fill", text: "onboarding.slide2Step2" },
      { symbol: "bell.badge.fill", text: "onboarding.slide2Step3" },
    ],
  },
  { id: "privacy", hero: "lock.shield.fill", title: "onboarding.slide3Title", body: "onboarding.slide3Body", button: "onboarding.slide3Button" },
]

function Hero({ hero, colors }) {
  if (hero === "icon") {
    return <Image source={require("../assets/icon-1024.png")} style={styles.appIcon} />
  }
  return (
    <View style={[styles.symbolHero, { backgroundColor: colors.accentSoft }]}>
      <SymbolView name={hero} tintColor={colors.accent} size={64} type="hierarchical" />
    </View>
  )
}

export default function OnboardingScreen() {
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()
  const { completeOnboarding } = useOnboarding()
  const listRef = useRef(null)
  const [index, setIndex] = useState(0)
  // Slides scroll when large text makes them taller than the space above
  // the footer, so nothing hides behind the button.
  const [footerHeight, setFooterHeight] = useState(160)
  const stepSymbolSize = useControlSize(30)

  const next = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    if (index < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true })
      setIndex(index + 1)
    } else {
      await completeOnboarding()
      router.replace("/")
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.accentSoft, "transparent"]}
        style={StyleSheet.absoluteFill}
        end={{ x: 0.5, y: 0.6 }}
        pointerEvents="none"
      />
      <FlatList
        ref={listRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.id}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <ScrollView
            style={{ width }}
            contentContainerStyle={[
              styles.slide,
              {
                paddingTop: insets.top + 40,
                paddingBottom: footerHeight + Spacing.lg,
              },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <Hero hero={item.hero} colors={colors} />
            <Text
              style={[Type.largeTitle, styles.title, { color: colors.label }]}
              maxFontSizeMultiplier={MaxScale.title}
            >
              {t(item.title)}
            </Text>
            {item.steps ? (
              <View style={styles.steps}>
                {item.steps.map((step) => (
                  <View key={step.text} style={styles.step}>
                    <SymbolView
                      name={step.symbol}
                      tintColor={colors.accent}
                      size={stepSymbolSize}
                    />
                    <Text style={[Type.title3, { color: colors.label, flex: 1 }]}>
                      {t(step.text)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[Type.body, styles.body, { color: colors.secondaryLabel }]}>
                {t(item.body)}
              </Text>
            )}
          </ScrollView>
        )}
      />

      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + Spacing.lg,
            backgroundColor: colors.background,
          },
        ]}
        onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}
      >
        <View style={styles.dots} accessibilityElementsHidden>
          {SLIDES.map((s, i) => (
            <View
              key={s.id}
              style={[
                styles.dot,
                { backgroundColor: i === index ? colors.accent : colors.fillStrong },
                i === index && styles.dotActive,
              ]}
            />
          ))}
        </View>
        <GlassButton label={t(SLIDES[index].button)} fullWidth onPress={next} />
        {/* Coming from another iPhone: restore instead of starting empty. */}
        <Pressable
          onPress={() => router.push("/backup")}
          accessibilityRole="button"
          hitSlop={8}
          style={styles.restore}
        >
          <Text style={[Type.subheadline, { color: colors.accent, fontWeight: "600" }]}>
            {t("backup.restoreLink")}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slide: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxxl,
  },
  appIcon: {
    width: 128,
    height: 128,
    borderRadius: 29,
    borderCurve: "continuous",
  },
  symbolHero: {
    width: 128,
    height: 128,
    borderRadius: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
    marginTop: Spacing.xxxl,
    marginBottom: Spacing.md,
  },
  body: {
    textAlign: "center",
  },
  steps: {
    alignSelf: "stretch",
    gap: Spacing.xl,
    marginTop: Spacing.lg,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.xl,
  },
  restore: {
    alignSelf: "center",
    marginTop: -Spacing.sm,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 22,
  },
})
