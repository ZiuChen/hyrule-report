import { createApp } from "vue"
import { createPinia } from "pinia"
import App from "./App.vue"
import { router } from "./router.js"
import { i18n } from "./i18n.js"
import { applyTheme } from "./lib/theme.js"
import "./styles.css"

applyTheme()
createApp(App).use(createPinia()).use(router).use(i18n).mount("#app")
