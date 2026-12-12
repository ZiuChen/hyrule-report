import { chromium } from "playwright"

const base = process.env.BASE_URL || "http://127.0.0.1:4173"
const saveDir = process.env.SAVE_DIR
const outDir = process.env.OUT_DIR || "/tmp/shots"

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
)
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 })
page.on("console", (m) => { if (m.type() === "error") console.log("console error:", m.text()) })
page.on("pageerror", (e) => console.log("page error:", e.message))

await page.addInitScript(() => localStorage.setItem("hyrule-report:locale", "zh-CN"))
await page.goto(base + "/", { waitUntil: "networkidle" })
await page.screenshot({ path: outDir + "/01-home.png", fullPage: true })

const input = page.locator("input[type=file]")
await input.setInputFiles(saveDir)
await page.waitForURL(/\/r\//, { timeout: 30000 })
await page.waitForTimeout(1200)
await page.screenshot({ path: outDir + "/02-report.png", fullPage: true })

const reportUrl = page.url()
await page.goto(reportUrl.replace(/\/r\/([^/]+)$/, "/r/$1/card"), { waitUntil: "networkidle" })
await page.waitForTimeout(800)
await page.screenshot({ path: outDir + "/03-card-page.png", fullPage: true })

const stage = page.locator(".stage").first()
const box = await stage.boundingBox()
if (box) {
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.32, { steps: 12 })
  await page.waitForTimeout(600)
  await stage.screenshot({ path: outDir + "/04-card-tilt.png" })
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 10 })
  await page.waitForTimeout(500)
  await stage.screenshot({ path: outDir + "/05-card-flat.png" })
}

console.log("done", reportUrl)
await browser.close()
