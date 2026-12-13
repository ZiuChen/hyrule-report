<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { useRoute, useRouter } from "vue-router"
import { buildLabels } from "@/lib/cardLabels"
import { decodeShare, modelFromShare, type SharePayload } from "@/lib/share"
import { PROJECT_URL } from "@/lib/config"
import { encode } from "qrcode-encoder"
import { type AppLocale } from "@/i18n"
import CardLive from "@/components/CardLive.vue"
import Button from "@/components/ui/Button.vue"

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()

const payload = computed<SharePayload | null>(() => {
  const raw = route.query.d
  return typeof raw === "string" ? decodeShare(raw) : null
})

const model = computed(() => {
  if (!payload.value) return null
  return modelFromShare(payload.value, buildLabels(t, locale.value as AppLocale), locale.value, PROJECT_URL, encode(PROJECT_URL))
})
</script>

<template>
  <div v-if="!model" class="py-24 text-center">
    <p class="serif text-sm text-dim">{{ t("share.broken") }}</p>
    <Button class="mt-4" variant="outline" @click="router.push('/')">{{ t("common.back") }}</Button>
  </div>

  <div v-else class="mx-auto grid max-w-4xl gap-8">
    <div class="min-w-0">
      <CardLive :model="model" />
      <p class="serif mt-5 text-center text-[11px] tracking-[0.16em] text-faint">{{ t("card.hint") }}</p>
    </div>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <Button @click="router.push('/')">{{ t("share.cta") }}</Button>
      <span class="text-[11px] text-faint">{{ t("share.note") }}</span>
    </div>
  </div>
</template>