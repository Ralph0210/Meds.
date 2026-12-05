import { Platform, Pressable, Text } from "react-native"
import { Host, Button, Label } from "@expo/ui/swift-ui"
import {
  buttonStyle,
  buttonBorderShape,
  controlSize,
  tint,
  frame,
  font,
  padding,
  labelStyle,
  foregroundStyle,
} from "@expo/ui/swift-ui/modifiers"
import { isLiquidGlassAvailable } from "expo-glass-effect"
import { useTheme, Radius, Type } from "../theme"

// SwiftUI's glass styles exist from iOS 26; before that they degrade to a
// plain text button, so use the filled/tinted capsule styles instead.
const HAS_GLASS = isLiquidGlassAvailable()

/**
 * Native SwiftUI button. Liquid Glass (`.glassProminent` / `.glass`) on iOS 26+,
 * `.borderedProminent` / `.bordered` capsules on iOS 16.4-25.
 */
export default function GlassButton({
  label,
  systemImage,
  onPress,
  prominent = true,
  fullWidth = false,
  color,
  style,
}) {
  const { colors } = useTheme()
  const tintColor = color || colors.accent

  if (Platform.OS !== "ios") {
    return (
      <Pressable
        onPress={onPress}
        style={[
          {
            backgroundColor: prominent ? tintColor : colors.fill,
            borderRadius: Radius.full,
            paddingVertical: 14,
            paddingHorizontal: 24,
            alignItems: "center",
          },
          style,
        ]}
      >
        <Text
          style={[
            Type.headline,
            { color: prominent ? colors.onAccent : tintColor },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    )
  }

  return (
    <Host
      matchContents={fullWidth ? { vertical: true } : true}
      style={style}
    >
      <Button
        onPress={onPress}
        modifiers={[
          buttonStyle(
            HAS_GLASS
              ? prominent
                ? "glassProminent"
                : "glass"
              : prominent
                ? "borderedProminent"
                : "bordered",
          ),
          ...(HAS_GLASS ? [] : [buttonBorderShape("capsule")]),
          controlSize("large"),
          tint(tintColor),
        ]}
      >
        {/* Frame goes on the label so the glass background stretches */}
        <Label
          title={label}
          systemImage={systemImage}
          modifiers={[
            font({ textStyle: "headline", weight: "semibold" }),
            padding({ vertical: 4 }),
            // SwiftUI draws white on the tint; dark mode's light orchid needs ink.
            ...(prominent && !color ? [foregroundStyle(colors.onAccent)] : []),
            ...(fullWidth ? [frame({ maxWidth: 10000 })] : []),
            ...(systemImage ? [] : [labelStyle("titleOnly")]),
          ]}
        />
      </Button>
    </Host>
  )
}
