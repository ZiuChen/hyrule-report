import { defineStore } from "pinia"
import { computed, ref } from "vue"
import { nanoid } from "nanoid"
import type { Report } from "@hyrule-report/botw"
import { db, type StoredReport } from "../lib/db.js"

export const useReportStore = defineStore("report", () => {
  const current = ref<Report | null>(null)
  const history = ref<StoredReport[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const cardReady = computed(() => current.value !== null)

  async function setReport(report: Report): Promise<string> {
    const id = nanoid(10)
    const label =
      "slot " + (report.slot + 1) + " · " + Math.floor(report.playtimeSec / 3600) + "h " + Math.floor((report.playtimeSec % 3600) / 60) + "m"
    const entry: StoredReport = { id, createdAt: Date.now(), label, report }
    current.value = report
    await db.reports.put(entry)
    await refresh()
    return id
  }

  async function load(id: string): Promise<Report | null> {
    const found = await db.reports.get(id)
    current.value = found ? found.report : null
    return current.value
  }

  async function refresh(): Promise<void> {
    history.value = await db.reports.orderBy("createdAt").reverse().limit(24).toArray()
  }

  async function remove(id: string): Promise<void> {
    await db.reports.delete(id)
    await refresh()
  }

  return { current, history, loading, error, cardReady, setReport, load, refresh, remove }
})
