import { useEffect, memo } from "react"
import Svg, { Circle, G } from "react-native-svg"
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from "react-native-reanimated"
import { useTheme } from "../theme"

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

const Segment = memo(function Segment({
  size,
  r,
  rotation,
  color,
  completed,
  strokeWidth,
  dashLength,
  circum,
}) {
  const progress = useSharedValue(completed ? 1 : 0)

  useEffect(() => {
    progress.value = withTiming(completed ? 1 : 0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    })
  }, [completed, progress])

  const animatedProps = useAnimatedProps(() => {
    const p = Math.max(0, progress.value)
    const dash = p * dashLength
    return {
      strokeDasharray: [dash, circum],
      // Hide the round cap "dot" a zero-length dash would draw
      strokeOpacity: Math.min(1, p * 6),
    }
  })

  return (
    <G rotation={rotation} origin={`${size / 2}, ${size / 2}`}>
      <AnimatedCircle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        animatedProps={animatedProps}
      />
    </G>
  )
})

/**
 * Segmented completion ring: one arc per dose. Taken doses fill in the
 * accent color; skipped and missed doses fill gray; doses still ahead stay
 * empty. A segment is { state } or, from older callers, { completed }.
 */
export default function ProgressRing({
  segments = [],
  size = 36,
  strokeWidth = 3,
  trackColor,
  color,
}) {
  const { colors } = useTheme()
  const fill = color || colors.accent
  const r = (size - strokeWidth) / 2
  const circum = 2 * Math.PI * r
  const total = segments.length

  // Round caps extend each arc by strokeWidth/2 at both ends; leave room.
  const gap = total > 1 ? strokeWidth + Math.max(1.5, size / 40) : 0
  const arc = total ? circum / total : 0
  const dashLength = Math.max(0.01, arc - gap)

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={trackColor || colors.ringTrack}
        strokeWidth={strokeWidth}
      />
      {segments.map((seg, i) => (
        <Segment
          key={i}
          size={size}
          r={r}
          rotation={-90 + (360 / total) * i + (gap / 2 / circum) * 360}
          color={seg.state && seg.state !== "taken" ? colors.muted : fill}
          completed={seg.state ? seg.state !== "pending" : seg.completed}
          strokeWidth={strokeWidth}
          dashLength={dashLength}
          circum={circum}
        />
      ))}
    </Svg>
  )
}
