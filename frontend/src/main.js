import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import './styles/tokens.css'
import App from './App.vue'
import router from './router'
import { useTheme } from './composables/useTheme'
import { useAuthStore } from './stores/auth'

// Initialize the saved or system theme prior to mounting
const { initTheme } = useTheme()
initTheme()

const app = createApp(App)
const pinia = createPinia()

// Global error handler to catch component and lifecycle errors
app.config.errorHandler = (err, instance, info) => {
  console.error('[Parkly Vue Error Handler]:', err, info)
}

app.use(pinia)
app.use(router)

// Initialize session auth verification on app startup
const authStore = useAuthStore()
authStore.initializeAuth().finally(() => {
  app.mount('#app')
})
