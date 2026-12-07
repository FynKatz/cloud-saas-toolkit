import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { createPinia } from 'pinia'
import { routes, setupRouterGuards } from './router'
import { useTheme } from './composables/useTheme'
import { usePreferencesStore } from './stores/preferences'
import { i18n } from './i18n'
import './style.css'
// ClickUp 导航区字体（只被 --cu-font-nav 引用，不影响内容区）
import '@fontsource-variable/roboto'
import App from './App.vue'

// LastPass injects a zero-size [data-lastpass-root] host whose closed shadow
// tree can sit above the app and intercept pointer events. Keep the extension
// installed, but remove that host so normal UI remains clickable.
function neutralizeLastPassOverlay() {
  document.querySelectorAll('[data-lastpass-root]').forEach((node) => node.remove())
}

function installLastPassOverlayGuard() {
  neutralizeLastPassOverlay()
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.addedNodes.length) neutralizeLastPassOverlay()
    }
  })
  observer.observe(document.body, { childList: true })
}

const router = createRouter({
  history: createWebHistory(),
  routes,
})

setupRouterGuards(router)

const pinia = createPinia()

const app = createApp(App)
app.use(router)
app.use(pinia)
app.use(i18n)

installLastPassOverlayGuard()

const isV2 = import.meta.env.VITE_NAV_V2 === '1'
if (isV2) {
  const preferences = usePreferencesStore()
  preferences.init()
  i18n.global.locale.value = preferences.locale
} else {
  const theme = useTheme()
  theme.init()
}

app.mount('#app')
