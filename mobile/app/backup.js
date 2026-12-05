import { useEffect, useRef, useState } from "react"
import { Alert, Share } from "react-native"
import { Stack, useLocalSearchParams, useRouter } from "expo-router"
import * as Haptics from "expo-haptics"
import * as DocumentPicker from "expo-document-picker"
import { File, Paths } from "expo-file-system"
import Constants from "expo-constants"
import { useQueryClient } from "@tanstack/react-query"
import {
  Host,
  Form,
  Section,
  Button,
  Text,
  VStack,
} from "@expo/ui/swift-ui"
import {
  tint,
  font,
  foregroundStyle,
  padding,
  listRowBackground,
  scrollContentBackground,
} from "@expo/ui/swift-ui/modifiers"
import { makeBackup, restoreBackup } from "../lib/db"
import {
  MAX_BACKUP_BYTES,
  backupFileName,
  parseBackup,
  summarizeBackup,
} from "../lib/backup-core"
import {
  rebuildAllNotifications,
  requestPermissions,
} from "../lib/notificationService"
import { toDateKey, parseDateKey } from "../lib/schedule"
import { longDate } from "../lib/format"
import { useOnboarding } from "../hooks/useOnboarding"
import { useTheme } from "../theme"
import { t } from "../lib/i18n"

/**
 * Your data & backup: make a backup file (shared through the share sheet)
 * and restore one (picked in Files, or opened from Files/AirDrop, which
 * arrives here as ?file=).
 */
export default function BackupScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { colors } = useTheme()
  const { hasSeenOnboarding, completeOnboarding } = useOnboarding()
  const { file: openedFile } = useLocalSearchParams()
  const [busy, setBusy] = useState(false)
  const handled = useRef(null)

  const rowBg = [listRowBackground(colors.surface)]

  const makeFile = async () => {
    setBusy(true)
    try {
      const backup = makeBackup({ appVersion: Constants.expoConfig?.version ?? null })
      const file = new File(Paths.cache, backupFileName(toDateKey(new Date())))
      if (file.exists) file.delete()
      file.create()
      await file.write(JSON.stringify(backup))
      await Share.share({ url: file.uri })
    } catch {
      Alert.alert(t("backup.makeFailed"))
    } finally {
      setBusy(false)
    }
  }

  const finish = async (backup, mode) => {
    try {
      const result = restoreBackup(backup, mode)
      await queryClient.invalidateQueries()
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      // Reminders belong to this phone: ask here, then schedule them.
      if (backup.medications.some((m) => m.notificationEnabled)) {
        await requestPermissions()
      }
      await rebuildAllNotifications()
      if (!hasSeenOnboarding) await completeOnboarding()
      const done = () => router.dismissTo("/")
      Alert.alert(
        t("backup.restored"),
        mode === "merge"
          ? t("backup.mergedDetail", { count: result.added })
          : t("backup.restoredDetail", { count: result.added }),
        [{ text: t("button.done"), onPress: done }],
        { onDismiss: done },
      )
    } catch {
      Alert.alert(t("backup.restoreFailed"))
    }
  }

  const confirmRestore = (backup) => {
    const s = summarizeBackup(backup)
    const lines = [t("backup.summaryMeds", { count: s.medications })]
    if (s.firstDate) {
      lines.push(
        t("backup.summaryDays", {
          count: s.days,
          from: longDate(parseDateKey(s.firstDate)),
        }),
      )
    }
    lines.push("", t("backup.chooseHow"))
    Alert.alert(t("backup.restoreTitle"), lines.join("\n"), [
      { text: t("backup.merge"), onPress: () => finish(backup, "merge") },
      {
        text: t("backup.replace"),
        style: "destructive",
        onPress: () => finish(backup, "replace"),
      },
      { text: t("button.cancel"), style: "cancel" },
    ])
  }

  const readFile = async (uri) => {
    const file = new File(uri)
    try {
      if ((file.size ?? 0) > MAX_BACKUP_BYTES) {
        Alert.alert(t("backup.tooBig"))
        return
      }
      const parsed = parseBackup(await file.text())
      if (!parsed.ok) {
        Alert.alert(
          parsed.reason === "newer" ? t("backup.newer") : t("backup.notBackup"),
        )
        return
      }
      confirmRestore(parsed.backup)
    } catch {
      Alert.alert(t("backup.readFailed"))
    } finally {
      // A file opened from Files or AirDrop is copied into our Inbox; tidy up.
      if (uri.includes("/Inbox/")) {
        try {
          file.delete()
        } catch {}
      }
    }
  }

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    })
    if (!result.canceled && result.assets?.[0]) readFile(result.assets[0].uri)
  }

  // Opened with a file (tapped in Files or AirDrop): go straight to restore.
  useEffect(() => {
    if (!openedFile || handled.current === openedFile) return
    handled.current = openedFile
    readFile(String(openedFile))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openedFile])

  const step = (title, detail) => (
    <VStack alignment="leading" spacing={2} modifiers={[padding({ vertical: 2 })]}>
      <Text modifiers={[font({ textStyle: "headline" })]}>{title}</Text>
      <Text
        modifiers={[
          font({ textStyle: "subheadline" }),
          foregroundStyle({ type: "hierarchical", style: "secondary" }),
        ]}
      >
        {detail}
      </Text>
    </VStack>
  )

  return (
    <>
      <Stack.Screen options={{ title: t("backup.title") }} />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="xmark"
          onPress={() => router.back()}
          accessibilityLabel={t("button.close")}
        />
      </Stack.Toolbar>

      <Host style={{ flex: 1, backgroundColor: colors.background }}>
        <Form modifiers={[tint(colors.accent), scrollContentBackground("hidden")]}>
          <Section
            modifiers={rowBg}
            footer={<Text>{t("backup.footer")}</Text>}
          >
            <Button
              label={busy ? t("backup.making") : t("backup.make")}
              systemImage="arrow.up.doc"
              onPress={busy ? undefined : makeFile}
            />
            <Button
              label={t("backup.restore")}
              systemImage="arrow.down.doc"
              onPress={pickFile}
            />
          </Section>

          <Section modifiers={rowBg} title={t("backup.movingTitle")}>
            {step(t("backup.step1"), t("backup.step1Detail"))}
            {step(t("backup.step2"), t("backup.step2Detail"))}
            {step(t("backup.step3"), t("backup.step3Detail"))}
          </Section>
        </Form>
      </Host>
    </>
  )
}
