import Dexie, { type Table } from "dexie"
import type { Report } from "@hyrule-report/botw"

export interface StoredReport {
  id: string
  createdAt: number
  label: string
  report: Report
}

class HyruleDB extends Dexie {
  reports!: Table<StoredReport, string>
  constructor() {
    super("hyrule-report")
    this.version(1).stores({ reports: "id, createdAt" })
  }
}

export const db = new HyruleDB()
