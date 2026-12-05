import { forwardRef, useRef, useState } from "react"
import { ScrollView, Text, View, StyleSheet, useWindowDimensions } from "react-native"
import { Stack } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { isLiquidGlassAvailable } from "expo-glass-effect"
import {
  useTheme,
  useFontScale,
  useContentWidth,
  MAX_CONTENT_WIDTH,
  Spacing,
  Type,
  MaxScale,
} from "../theme"

// Height of the navigation bar's button row. Bar buttons are centered in it.
export const BAR_HEIGHT = 44
const TITLE_LINE = Type.largeTitle.lineHeight
// Center the large title on the bar buttons, so it shares their row.
const TITLE_TOP = (BAR_HEIGHT - TITLE_LINE) / 2
const HAS_GLASS = isLiquidGlassAvailable()
// How close to the top (in points) counts as "near the top".
const NEAR_EDGE = 1200

/**
 * Scrolling page for a tab root. The large title sits on the same row as the
 * native toolbar buttons rather than below them, then hands off to a small
 * centered title in the bar once it scrolls away.
 *
 * `trailingSpace` reserves room on the right for that screen's toolbar buttons.
 * `subtitle` is a quiet line under the title (Today's date, a count), so every
 * tab opens with the same title, subtitle, then content rhythm.
 * `onNearTop` fires as the top comes into reach, to load earlier content;
 * other props go to the ScrollView.
 */
const TabPage = forwardRef(function TabPage(
  {
    title,
    subtitle,
    trailingSpace = 76,
    onNearTop,
    children,
    contentContainerStyle,
    ...scrollProps
  },
  ref,
) {
  const insets = useSafeAreaInsets()
  const { colors, isDark } = useTheme()
  // The title grows a little with the text size; its row grows with it.
  const titleHeight = TITLE_LINE * Math.min(useFontScale(), MaxScale.title)
  const contentWidth = useContentWidth()
  // On iPad and Mac the tabs sit in the top bar, so the large title can't
  // share that row: it starts just below it instead.
  const wide = useWindowDimensions().width > MAX_CONTENT_WIDTH
  const titleTop = wide ? BAR_HEIGHT + Spacing.sm : TITLE_TOP
  const [collapsed, setCollapsed] = useState(false)
  // Content height onNearTop last fired at, so it fires once per batch.
  const firedAt = useRef(0)

  const onScroll = (e) => {
    const { contentOffset, contentSize } = e.nativeEvent
    const next = contentOffset.y > TITLE_LINE
    if (next !== collapsed) setCollapsed(next)
    if (
      onNearTop &&
      contentSize.height !== firedAt.current &&
      contentOffset.y < NEAR_EDGE
    ) {
      firedAt.current = contentSize.height
      onNearTop()
    }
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
        {...scrollProps}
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
            paddingTop: insets.top + titleTop,
            paddingBottom: insets.bottom + 100,
            // A readable column on wide screens; the full width on phones.
            width: contentWidth,
            alignSelf: "center",
          },
          contentContainerStyle,
        ]}
      >
        <View
          style={[
            styles.titleRow,
            { height: titleHeight, paddingRight: wide ? 0 : trailingSpace },
          ]}
        >
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            // Shares its row with the toolbar buttons, so it grows only so
            // far; the subtitle and content below grow all the way.
            maxFontSizeMultiplier={MaxScale.title}
            style={[Type.largeTitle, { color: colors.label }]}
          >
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.secondaryLabel }]}>
            {subtitle}
          </Text>
        ) : null}
        {children}
      </ScrollView>
    </>
  )
})

export default TabPage

const styles = StyleSheet.create({
  titleRow: {
    justifyContent: "center",
    paddingLeft: Spacing.lg + 2,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Type.subheadline,
    fontWeight: "500",
    paddingHorizontal: Spacing.lg + 2,
    marginBottom: Spacing.md,
  },
})
