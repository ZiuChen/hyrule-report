import { chromium } from "playwright"

const base = process.env.BASE_URL || "http://localhost:4173"
const saveDir = process.env.SAVE_DIR
const outDir = process.env.OUT_DIR || "/tmp/shots"

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})

async function run(theme) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on("pageerror", (e) => console.log("page error:", e.message))
  await page.addInitScript(([t, loc]) => {
    localStorage.setItem("hyrule-report:locale", loc)
    localStorage.setItem("hyrule-report:theme", t)
  }, [theme, process.env.LOCALE ?? "zh-CN"])
  await page.goto(base + "/", { waitUntil: "networkidle" })
  await page.screenshot({ path: outDir + "/" + theme + "-home.png", fullPage: true })

  await page.locator("input[type=file]").setInputFiles(saveDir)
  await page.waitForURL(/\/r\//, { timeout: 30000 })
  await page.waitForTimeout(1400)

  // landing page is the card now
  await page.addStyleTag({ content: "header{position:static !important}" })
  const stage = page.locator(".stage").first()
  const box = await stage.boundingBox()
  if (box) {
    await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.3, { steps: 12 })
    await page.waitForTimeout(700)
    await stage.screenshot({ path: outDir + "/" + theme + "-card.png" })
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 8 })
    await page.waitForTimeout(400)
  }

  const cardUrl = page.url()
  await page.goto(cardUrl.replace(/\/r\/([^/]+)\/card$/, "/r/$1"), { waitUntil: "networkidle" })
  await page.waitForTimeout(900)
  await page.screenshot({ path: outDir + "/" + theme + "-report.png", fullPage: true })

  await ctx.close()
}

await run("dark")
await run("light")
console.log("done")
await browser.close()
