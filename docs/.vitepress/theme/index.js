import DefaultTheme from 'vitepress/theme'
import ScreenshotFrame from './components/ScreenshotFrame.vue'
import GitHubStars from './components/GitHubStars.vue'
import HomePage from './components/HomePage.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ScreenshotFrame', ScreenshotFrame)
    app.component('GitHubStars', GitHubStars)
    app.component('HomePage', HomePage)
  }
}
