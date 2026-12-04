import { View, Text, StyleSheet } from "react-native"
import { SymbolView } from "expo-symbols"
import GlassButton from "./GlassButton"
import { useTheme, Spacing, Type } from "../theme"

/** Mirrors SwiftUI's ContentUnavailableView. */
export default function EmptyState({
  symbol,
  title,
  description,
  actionLabel,
  actionSymbol,
  onAction,
  compact = false,
}) {
  const { colors } = useTheme()
  return (
    <View style={[styles.container, compact && styles.compact]}>
      <SymbolView
        name={symbol}
        tintColor={colors.secondaryLabel}
        size={compact ? 36 : 52}
        type="hierarchical"
      />
      <Text style={[compact ? Type.headline : Type.title2, styles.title, { color: colors.label }]}>
        {title}
      </Text>
      {description ? (
        <Text style={[Type.subheadline, styles.desc, { color: colors.secondaryLabel }]}>
          {description}
        </Text>
      ) : null}
      {onAction ? (
        <GlassButton
          label={actionLabel}
          systemImage={actionSymbol}
          onPress={onAction}
          style={{ marginTop: Spacing.lg }}
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: Spacing.xxxl,
    paddingVertical: 56,
  },
  compact: {
    paddingVertical: Spacing.xxxl,
  },
  title: {
    marginTop: Spacing.md,
    textAlign: "center",
  },
  desc: {
    marginTop: Spacing.xs,
    textAlign: "center",
  },
})
