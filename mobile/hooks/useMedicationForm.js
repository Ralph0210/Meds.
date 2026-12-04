import { useState, useEffect, useRef } from "react"
import { ICON_KEYS } from "../theme/icons"
import {
  MED_COLORS,
  DEFAULT_MED_COLOR,
  normalizeMedColor,
} from "../theme/medColors"
import { toDateKey } from "../lib/schedule"

const SUPPORTED_COLORS = MED_COLORS.map((c) => c.light)

const defaults = () => ({
  name: "",
  dosageQuantity: "",
  dosageUnit: "pill",
  type: "daily",
  frequency: "1x Daily",
  times: ["Morning"],
  config: { startDate: toDateKey(new Date()) },
  color: DEFAULT_MED_COLOR,
  icon: ICON_KEYS[0],
  notificationEnabled: false,
  notificationTimes: {},
})

const fromMedication = (medication) => ({
  name: medication.name || "",
  dosageQuantity: medication.dosage
    ? medication.dosage.replace(/[a-zA-Z\s]/g, "")
    : "",
  dosageUnit:
    medication.dosage && medication.dosage.includes("mg")
      ? "mg"
      : medication.dosage && medication.dosage.includes("ml")
        ? "ml"
        : "pill",
  type: medication.type || "daily",
  frequency: medication.frequency || "1x Daily",
  times: medication.times?.length ? medication.times : ["Morning"],
  config: medication.config || {},
  color: normalizeMedColor(medication.color),
  icon: medication.icon || ICON_KEYS[0],
  notificationEnabled: medication.notificationEnabled || false,
  notificationTimes: medication.notificationTimes || {},
})

const pickDose = (f) => ({
  dosageQuantity: f.dosageQuantity,
  dosageUnit: f.dosageUnit,
})

const buildForm = (medication) =>
  medication ? fromMedication(medication) : defaults()

export const useMedicationForm = (medication) => {
  const isNew = !medication?.id

  // Initialise synchronously so native inputs mount with the right values.
  const [form, setForm] = useState(() => buildForm(medication))
  const initialDose = useRef(pickDose(form))

  // Reset if a different medication is passed in.
  const lastId = useRef(medication?.id)
  useEffect(() => {
    if (lastId.current !== medication?.id) {
      lastId.current = medication?.id
      const next = buildForm(medication)
      initialDose.current = pickDose(next)
      setForm(next)
    }
  }, [medication])

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }))

  const updateConfig = (key, value) => {
    setForm((prev) => ({
      ...prev,
      config: { ...prev.config, [key]: value },
    }))
  }

  const getFinalDosage = () => {
    // Untouched dose: keep the stored text exactly as it was written.
    if (
      medication?.dosage &&
      initialDose.current &&
      form.dosageQuantity === initialDose.current.dosageQuantity &&
      form.dosageUnit === initialDose.current.dosageUnit
    ) {
      return medication.dosage
    }
    if (!form.dosageQuantity) return ""
    const qty = form.dosageQuantity
    const unit = form.dosageUnit
    if (unit === "pill") {
      const isPlural = parseFloat(qty) > 1
      return `${qty} pill${isPlural ? "s" : ""}`
    }
    return `${qty} ${unit}`
  }

  return {
    form,
    setForm,
    update,
    isNew,
    updateConfig,
    getFinalDosage,
    SUPPORTED_COLORS,
  }
}
