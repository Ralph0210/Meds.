import { useEffect } from "react"
import { Pressable } from "react-native"
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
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
}) {
  const { colors } = useTheme()
  const tint = color || colors.accent
  const progress = useSharedValue(checked ? 1 : 0)
  const scale = useSharedValue(1)

  useEffect(() => {
    progress.value = withTiming(checked ? 1 : 0, { duration: 180 })
  }, [checked, progress])

  const handlePress = () => {
    if (disabled) return
    if (!checked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    }
    scale.value = withSequence(
      withSpring(0.82, { damping: 20, stiffness: 600 }),
      withSpring(1, { damping: 9, stiffness: 260 }),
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
            name="checkmark"
            tintColor={colors.onAccent}
            size={size * 0.5}
            weight="bold"
          />
        </Animated.View>
      </Animated.View>
    </Pressable>
  )
}
