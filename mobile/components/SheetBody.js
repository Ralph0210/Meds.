import { ScrollView, View } from "react-native"
import { useStacked } from "../theme"

/**
 * Body of a fit-to-content sheet. At the largest text sizes the sheet opens
 * full height (see app/_layout.js) and this scrolls, so its button stays reachable.
 */
export default function SheetBody({ style, children }) {
  if (useStacked()) {
    return <ScrollView contentContainerStyle={style}>{children}</ScrollView>
  }
  return <View style={style}>{children}</View>
}
