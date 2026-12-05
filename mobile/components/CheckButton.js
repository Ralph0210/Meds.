import { useEffect } from "react"
import { Pressable } from "react-native"
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  Easing,
  withSequence,
  withTiming,
  interpolateColor,
} from "react-native-reanimated"
import * as Haptics from "expo-haptics"
import { SymbolView } from "expo-symbols"
import { useTheme } from "../theme"

/**
 * Round "taken" toggle, in the style of Reminders: an outlined circle that
 * fills with the accent color and pops a checkmark.
 */
export default function CheckButton({
  checked,
  onToggle,
  color,
  size = 30,
  disabled = false,
  accessibilityLabel,
  accessibilityActions,
  onAccessibilityAction,
  skipped = false,
}) {
  const { colors } = useTheme()
  // A skipped dose fills gray with a dash; tapping it still marks it taken.
  const showSkipped = skipped && !checked
  const tint = showSkipped ? colors.muted : color || colors.accent
  const filled = checked || showSkipped
  const progress = useSharedValue(filled ? 1 : 0)
  const scale = useSharedValue(1)

  useEffect(() => {
    progress.value = withTiming(filled ? 1 : 0, { duration: 150 })
  }, [filled, progress])

  const handlePress = () => {
    if (disabled) return
    if (!checked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    }
    // A quick press, no bounce: about 180ms in all.
    scale.value = withSequence(
      withTiming(0.9, { duration: 60 }),
      withTiming(1, { duration: 120, easing: Easing.out(Easing.quad) }),
    )
    onToggle?.(!checked)
  }

  const circleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ["transparent", tint],
    ),
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.tertiaryLabel, tint],
    ),
  }))

  const checkStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.5 + progress.value * 0.5 }],
  }))

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
    >
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: 2,
            alignItems: "center",
            justifyContent: "center",
            opacity: disabled ? 0.4 : 1,
          },
          circleStyle,
        ]}
      >
        <Animated.View style={checkStyle}>
          <SymbolView
            name={showSkipped ? "minus" : "checkmark"}
            tintColor={showSkipped ? "#FFFFFF" : colors.onAccent}
            size={size * 0.5}
            weight="bold"
          />
        </Animated.View>
      </Animated.View>
    </Pressable>
  )
}
