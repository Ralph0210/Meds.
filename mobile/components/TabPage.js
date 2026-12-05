import { forwardRef, useState } from "react"
import { ScrollView, Text, View, StyleSheet } from "react-native"
import { Stack } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { isLiquidGlassAvailable } from "expo-glass-effect"
import { useTheme, Spacing, Type } from "../theme"

// Height of the navigation bar's button row. Bar buttons are centered in it.
const BAR_HEIGHT = 44
const TITLE_LINE = Type.largeTitle.lineHeight
// Center the large title on the bar buttons, so it shares their row.
const TITLE_TOP = (BAR_HEIGHT - TITLE_LINE) / 2
const HAS_GLASS = isLiquidGlassAvailable()

/**
 * Scrolling page for a tab root. The large title sits on the same row as the
 * native toolbar buttons rather than below them, then hands off to a small
 * centered title in the bar once it scrolls away.
 *
 * `trailingSpace` reserves room on the right for that screen's toolbar buttons.
 */
const TabPage = forwardRef(function TabPage(
  { title, trailingSpace = 76, children, contentContainerStyle },
  ref,
) {
  const insets = useSafeAreaInsets()
  const { colors, isDark } = useTheme()
  const [collapsed, setCollapsed] = useState(false)

  const onScroll = (e) => {
    const next = e.nativeEvent.contentOffset.y > TITLE_LINE
    if (next !== collapsed) setCollapsed(next)
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: collapsed ? title : "",
          // The large title lives under the bar, so the iOS 26 edge effect
          // stays off until it has scrolled away, then content fades softly.
          scrollEdgeEffects: { top: collapsed ? "soft" : "hidden" },
          // iOS 26+ draws its own scroll-edge effect under the bar. Earlier
          // systems get a material once content scrolls underneath.
          headerBlurEffect: HAS_GLASS
            ? undefined
            : collapsed
              ? isDark
                ? "systemChromeMaterialDark"
                : "systemChromeMaterialLight"
              : "none",
        }}
      />
      <ScrollView
        ref={ref}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        automaticallyAdjustsScrollIndicatorInsets={false}
        scrollIndicatorInsets={{
          top: insets.top + BAR_HEIGHT,
          bottom: insets.bottom + 49,
        }}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          {
            paddingTop: insets.top + TITLE_TOP,
            paddingBottom: insets.bottom + 100,
          },
          contentContainerStyle,
        ]}
      >
        <View style={[styles.titleRow, { paddingRight: trailingSpace }]}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[Type.largeTitle, { color: colors.label }]}
          >
            {title}
          </Text>
        </View>
        {children}
      </ScrollView>
    </>
  )
})

export default TabPage

const styles = StyleSheet.create({
  titleRow: {
    height: TITLE_LINE,
    justifyContent: "center",
    paddingLeft: Spacing.lg + 2,
    marginBottom: Spacing.xs,
  },
})
