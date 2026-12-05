import { Text, StyleSheet, Linking } from "react-native"
import { Stack, useRouter } from "expo-router"
import Constants from "expo-constants"
import MedIcon from "../../../components/MedIcon"
import TabPage from "../../../components/TabPage"
import EmptyState from "../../../components/EmptyState"
import { ListSection, ListRow, SettingsIcon } from "../../../components/List"
import { useMedications } from "../../../lib/queries"
import { medSummary } from "../../../lib/format"
import { useTheme, useControlSize, Type } from "../../../theme"
import { t } from "../../../lib/i18n"

const FEEDBACK_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLScwpJBmzQLoayctrKH54pNFc9kmrxBxRkF7AFPg-wjoHhV3ag/viewform?usp=dialog"

export default function MedicationsScreen() {
  const router = useRouter()
  const { colors } = useTheme()
  const iconSize = useControlSize(40)
  const { data: meds = [], isLoading } = useMedications()

  const add = () => router.push("/medication")
  const edit = (id) => router.push({ pathname: "/medication", params: { id } })

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          onPress={add}
          accessibilityLabel={t("button.addMedication")}
        />
      </Stack.Toolbar>

      <TabPage
        title={t("tabs.medications")}
        subtitle={
          meds.length > 0 ? t("manager.footer", { count: meds.length }) : undefined
        }
      >
        {isLoading ? null : meds.length === 0 ? (
          <EmptyState
            symbol="pills"
            title={t("home.noMedsTitle")}
            description={t("home.noMedsDesc")}
            actionLabel={t("button.addMedication")}
            actionSymbol="plus"
            onAction={add}
          />
        ) : (
          <ListSection separatorInset={68}>
            {meds.map((med) => (
              <ListRow
                key={med.id}
                minHeight={64}
                leading={
                  <MedIcon icon={med.icon} color={med.color} size={iconSize} />
                }
                title={med.name || t("manager.unnamedMedication")}
                subtitle={medSummary(med)}
                chevron
                onPress={() => edit(med.id)}
              />
            ))}
          </ListSection>
        )}

        <ListSection header={t("settings.title")} separatorInset={58}>
          <ListRow
            leading={<SettingsIcon symbol="externaldrive.fill" tone="purple" />}
            title={t("backup.settingsRow")}
            chevron
            onPress={() => router.push("/backup")}
          />
          <ListRow
            leading={<SettingsIcon symbol="globe" tone="blue" />}
            title={t("settings.language")}
            trailing={
              <Text style={[Type.body, { color: colors.secondaryLabel }]}>
                {t("settings.languageName")}
              </Text>
            }
            accessibilityLabel={`${t("settings.language")}, ${t("settings.languageName")}`}
            external
            // iOS keeps each app's language in Settings › Meds.
            onPress={() => Linking.openSettings()}
          />
          <ListRow
            leading={<SettingsIcon symbol="lock.shield.fill" tone="green" />}
            title={t("settings.privacy")}
            chevron
            onPress={() => router.push("/privacy")}
          />
          <ListRow
            leading={
              <SettingsIcon
                symbol="bubble.left.and.text.bubble.right.fill"
                tone="blue"
              />
            }
            title={t("settings.feedback")}
            external
            onPress={() => Linking.openURL(FEEDBACK_URL)}
          />
          <ListRow
            leading={<SettingsIcon symbol="info.circle.fill" tone="gray" />}
            title={t("settings.about")}
            chevron
            onPress={() => router.push("/about")}
          />
        </ListSection>

        <Text style={[styles.version, { color: colors.tertiaryLabel }]}>
          {t("about.versionLine", {
            version: Constants.expoConfig?.version ?? "",
          })}
        </Text>
      </TabPage>
    </>
  )
}

const styles = StyleSheet.create({
  version: {
    ...Type.footnote,
    textAlign: "center",
  },
})
