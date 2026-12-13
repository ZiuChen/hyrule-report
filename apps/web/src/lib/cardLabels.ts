import { killDisplayName } from "@hyrule-report/botw"
import type { CardLabels } from "@hyrule-report/card"
import type { Composer } from "vue-i18n"
import type { AppLocale } from "@/i18n"
import { enemyIcon } from "@/lib/icons"

export function buildLabels(t: Composer["t"], locale: AppLocale): CardLabels {
  return {
    title: "Hyrule Report",
    subtitle: t("card.subtitle"),
    playtime: t("report.playtime"),
    hostPlaytime: t("report.hostPlaytime"),
    kills: t("report.kills"),
    killTotal: t("report.killTotal", { n: "{n}" }),
    bosses: t("report.bosses"),
    grade: "GRADE",
    achievements: t("report.achievements"),
    tagline: t("card.tagline"),
    slot: t("report.slot"),
    footer: "hyrule-report",
    ringShrines: t("card.labelShrines"),
    ringTowers: t("card.labelTowers"),
    ringBeasts: t("card.labelBeasts"),
    ringKoroks: t("card.labelKoroks"),
    ringLocations: t("card.labelLocations"),
    ringCompendium: t("card.labelCompendium"),
    killName: (k) => killDisplayName(k, locale),
    killIcon: (slug) => enemyIcon(slug)
  }
}