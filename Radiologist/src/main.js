import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './index.css' // Tailwind import

createApp(App).use(router).mount('#app')
