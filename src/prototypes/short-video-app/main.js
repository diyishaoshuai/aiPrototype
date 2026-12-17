import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import 'vant/es/style/base.css'
import { Button, NavBar } from 'vant'
import 'vant/es/button/style'
import 'vant/es/nav-bar/style'
import App from './App.vue'
import routes from './router'

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

const app = createApp(App)
app.use(router)
app.use(Button).use(NavBar)
app.mount('#app')
