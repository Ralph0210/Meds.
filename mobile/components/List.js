import { Children, Fragment, isValidElement } from "react"
import { View, Text, Pressable, StyleSheet } from "react-native"
import { SymbolView } from "expo-symbols"
import { useTheme, Spacing, Radius, Type } from "../theme"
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

/** A tappable list row: leading view, title/subtitle, trailing view/chevron. */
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
  const content = (pressed) => (
    <View
      style={[
        styles.row,
        { minHeight },
        pressed && { backgroundColor: colors.fill },
      ]}
    >
      {leading}
      <View style={styles.rowText}>
        <Text
          style={[
            Type.body,
            { color: destructive ? colors.danger : colors.label },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[Type.subheadline, { color: colors.secondaryLabel }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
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
  return (
    <View style={[styles.settingsIcon, { backgroundColor: bg }]}>
      <SymbolView name={symbol} tintColor={fg} size={17} weight="semibold" />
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
  settingsIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
})
