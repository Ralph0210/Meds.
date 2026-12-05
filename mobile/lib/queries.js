import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getMedications,
  getRecord,
  getRecords,
  getFirstRecordDate,
  updateRecord,
  addMedication,
  updateMedication,
  deleteMedication,
} from "./db"
import {
  rescheduleNotificationsForMedication,
  cancelNotificationsForMedication,
} from "./notificationService"

export const useMedications = () =>
  useQuery({
    queryKey: ["medications"],
    queryFn: () => getMedications(),
  })

export const useRecord = (dateKey) =>
  useQuery({
    queryKey: ["record", dateKey],
    queryFn: () => getRecord(dateKey) || { data: {} },
    placeholderData: (prev) => prev,
  })

export const useRecords = (fromKey, toKey) =>
  useQuery({
    queryKey: ["history", fromKey, toKey],
    queryFn: () => getRecords(fromKey, toKey),
    placeholderData: (prev) => prev,
  })

/** First date anything was recorded ("YYYY-MM-DD"), or null. */
export const useFirstRecordDate = () =>
  useQuery({
    queryKey: ["firstRecord"],
    queryFn: () => getFirstRecordDate(),
  })

/** Toggle a dose on a date with an optimistic update. */
export function useToggleDose(dateKey) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ key, value }) => updateRecord(dateKey, key, value),
    onMutate: async ({ key, value }) => {
      await queryClient.cancelQueries({ queryKey: ["record", dateKey] })
      const previous = queryClient.getQueryData(["record", dateKey])
      queryClient.setQueryData(["record", dateKey], (old) => ({
        ...old,
        data: { ...old?.data, [key]: value },
      }))
      // Keep range caches (week strip / calendar) in sync immediately
      queryClient.setQueriesData({ queryKey: ["history"] }, (old) => {
        if (!old) return old
        const range = old
        const current = range[dateKey]?.data || {}
        return { ...range, [dateKey]: { ...range[dateKey], date: dateKey, data: { ...current, [key]: value } } }
      })
      return { previous }
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(["record", dateKey], context?.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["record", dateKey] })
      queryClient.invalidateQueries({ queryKey: ["history"] })
      queryClient.invalidateQueries({ queryKey: ["firstRecord"] })
    },
  })
}

const makeKeys = (times) => {
  const baseId = Math.random().toString(36).slice(2, 11)
  return times.map((_, i) => `med_${baseId}_${i}`)
}

/** Save (create or update) a medication and rebuild its reminders. */
export function useSaveMedication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (medData) => {
      const payload = { ...medData }
      const isNew = !payload.id

      // Tracking keys must line up 1:1 with time slots. Keep existing keys
      // where possible so history for unchanged slots is preserved.
      const existing = payload.keys || []
      if (existing.length !== payload.times.length) {
        const fresh = makeKeys(payload.times)
        payload.keys = payload.times.map((_, i) => existing[i] || fresh[i])
      }

      let id = payload.id
      if (isNew) {
        delete payload.id
        id = await addMedication(payload)
      } else {
        await updateMedication(payload)
      }
      await rescheduleNotificationsForMedication({ ...payload, id })
      return id
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["medications"] })
    },
  })
}

export function useDeleteMedication() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id) => {
      await deleteMedication(id)
      await cancelNotificationsForMedication(id)
    },
    onSettled: () => {
      queryClient.invalidateQueries()
    },
  })
}
