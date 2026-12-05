import { useEffect, useRef } from "react"
import { AppState } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { isLiquidGlassAvailable } from "expo-glass-effect"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { StatusBar } from "expo-status-bar"
import { initDatabase } from "../lib/db"
import { OnboardingProvider, useOnboarding } from "../hooks/useOnboarding"
import { useAppStore } from "../store/useAppStore"
import { useTheme, useStacked, Palette } from "../theme"
import { t } from "../lib/i18n"

SplashScreen.preventAutoHideAsync()

// iOS 26+ sheets have a Liquid Glass background of their own; earlier
// systems need an opaque one.
const HAS_GLASS = isLiquidGlassAvailable()

// Synchronous SQLite: make sure tables exist before any screen queries them.
initDatabase()

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: Infinity } },
})

const navTheme = (scheme) => {
  const base = scheme === "dark" ? DarkTheme : DefaultTheme
  const c = Palette[scheme]
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.accent,
      background: c.background,
      card: c.surface,
      text: c.label,
      border: c.separator,
    },
  }
}

function RootNavigator() {
  const { hasSeenOnboarding, isLoading } = useOnboarding()
  const resetToToday = useAppStore((s) => s.resetToToday)
  const appState = useRef(AppState.currentState)
  const { scheme, colors } = useTheme()
  // Huge text can outgrow a fit-to-content sheet: open full height and scroll.
  const sheetDetents = useStacked() ? [1.0] : "fitToContents"

  // Jump back to today when returning to the app after it was backgrounded
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (appState.current.match(/inactive|background/) && next === "active") {
        resetToToday()
      }
      appState.current = next
    })
    return () => sub.remove()
  }, [resetToToday])

  useEffect(() => {
    if (!isLoading) SplashScreen.hideAsync()
  }, [isLoading])

  if (isLoading) return null

  return (
    <ThemeProvider value={navTheme(scheme)}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!hasSeenOnboarding}>
          <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
        </Stack.Protected>

        <Stack.Protected guard={hasSeenOnboarding}>
          <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
          <Stack.Screen
            name="medication"
            options={{
              presentation: "modal",
              headerShown: true,
              contentStyle: { backgroundColor: HAS_GLASS ? "transparent" : colors.surface },
            }}
          />
          <Stack.Screen
            name="privacy"
            options={{
              presentation: "formSheet",
              sheetAllowedDetents: sheetDetents,
              sheetGrabberVisible: true,
              sheetCornerRadius: 32,
              contentStyle: { backgroundColor: HAS_GLASS ? "transparent" : colors.surface },
              title: t("privacy.title"),
            }}
          />
          <Stack.Screen
            name="about"
            options={{
              presentation: "formSheet",
              sheetAllowedDetents: sheetDetents,
              sheetGrabberVisible: true,
              sheetCornerRadius: 32,
              contentStyle: { backgroundColor: HAS_GLASS ? "transparent" : colors.surface },
              title: t("settings.about"),
            }}
          />
        </Stack.Protected>

        {/* Reachable before onboarding too: a new iPhone can restore first. */}
        <Stack.Screen
          name="backup"
          options={{
            presentation: "modal",
            headerShown: true,
            contentStyle: { backgroundColor: HAS_GLASS ? "transparent" : colors.surface },
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  )
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <OnboardingProvider>
          <RootNavigator />
        </OnboardingProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}
