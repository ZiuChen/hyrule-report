import { createRouter, createWebHashHistory } from "vue-router"

export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: "/", name: "home", component: () => import("./views/HomeView.vue") },
    { path: "/r/:id", name: "report", component: () => import("./views/ReportView.vue"), props: true },
    { path: "/r/:id/card", name: "card", component: () => import("./views/CardView.vue"), props: true },
    { path: "/s", name: "shared", component: () => import("./views/SharedCardView.vue") },
    { path: "/compare", name: "compare", component: () => import("./views/CompareView.vue") },
    { path: "/:pathMatch(.*)*", redirect: "/" }
  ]
})
