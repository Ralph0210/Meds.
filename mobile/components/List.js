import { Children, Fragment, isValidElement } from "react"
import { View, Text, Pressable, StyleSheet } from "react-native"
import { SymbolView } from "expo-symbols"
import {
  useTheme,
  useStacked,
  useControlSize,
  Spacing,
  Radius,
  Type,
} from "../theme"
import { paletteTile } from "../theme/medColors"

/**
 * iOS inset-grouped list section: optional header, a rounded card holding
 * rows separated by inset hairlines, and optional footer.
 */
export function ListSection({
  header,
  headerAccessory,
  footer,
  children,
  separatorInset = 16,
  style,
}) {
  const { colors } = useTheme()
  const rows = Children.toArray(children).filter(isValidElement)
  return (
    <View style={[styles.section, style]}>
      {header ? (
        <View style={styles.headerRow}>
          {typeof header === "string" ? (
            <Text
              style={[styles.header, { color: colors.label }]}
              accessibilityRole="header"
            >
              {header}
            </Text>
          ) : (
            header
          )}
          {headerAccessory}
        </View>
      ) : null}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {rows.map((row, i) => (
          <Fragment key={row.key ?? i}>
            {i > 0 && (
              <View
                style={[
                  styles.separator,
                  { marginLeft: separatorInset, backgroundColor: colors.separator },
                ]}
              />
            )}
            {row}
          </Fragment>
        ))}
      </View>
      {footer ? (
        <Text style={[styles.footer, { color: colors.secondaryLabel }]}>
          {footer}
        </Text>
      ) : null}
    </View>
  )
}

/**
 * A tappable list row: leading view, title/subtitle, trailing view/chevron.
 * At the largest text sizes the leading view sits above the words, text
 * wraps instead of cutting off, and the trailing view moves under the title.
 */
export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  chevron = false,
  external = false,
  onPress,
  destructive = false,
  minHeight = 52,
  accessibilityLabel,
}) {
  const { colors } = useTheme()
  const stacked = useStacked()
  const lines = stacked ? 0 : 1
  const content = (pressed) => (
    <View
      style={[
        styles.row,
        { minHeight },
        pressed && { backgroundColor: colors.fill },
      ]}
    >
      {stacked ? null : leading}
      <View style={[styles.rowText, stacked && styles.rowTextStacked]}>
        {stacked ? leading : null}
        <Text
          style={[
            Type.body,
            { color: destructive ? colors.danger : colors.label },
          ]}
          numberOfLines={lines}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[Type.subheadline, { color: colors.secondaryLabel }]}
            numberOfLines={lines}
          >
            {subtitle}
          </Text>
        ) : null}
        {stacked ? trailing : null}
      </View>
      {stacked ? null : trailing}
      {chevron || external ? (
        <SymbolView
          name={external ? "arrow.up.right" : "chevron.right"}
          tintColor={colors.tertiaryLabel}
          size={external ? 13 : 14}
          weight="semibold"
        />
      ) : null}
    </View>
  )

  if (!onPress) return content(false)
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={external ? "link" : "button"}
      accessibilityLabel={accessibilityLabel}
    >
      {({ pressed }) => content(pressed)}
    </Pressable>
  )
}

/** Settings-style rounded square: pastel tile with a colored symbol. `tone` is a palette id. */
export function SettingsIcon({ symbol, tone = "gray" }) {
  const { scheme } = useTheme()
  const { fg, bg } = paletteTile(tone, scheme)
  const size = useControlSize(30)
  return (
    <View
      style={[
        styles.settingsIcon,
        { width: size, height: size, borderRadius: size * 0.27, backgroundColor: bg },
      ]}
    >
      <SymbolView
        name={symbol}
        tintColor={fg}
        size={Math.round(size * 0.57)}
        weight="semibold"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  section: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xxl,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  header: {
    ...Type.title3,
    fontWeight: "700",
  },
  card: {
    borderRadius: Radius.card,
    borderCurve: "continuous",
    overflow: "hidden",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  footer: {
    ...Type.footnote,
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  rowTextStacked: {
    gap: Spacing.xs,
  },
  settingsIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
})
