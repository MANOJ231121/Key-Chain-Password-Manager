import DefaultTheme from 'vitepress/theme'
import ScreenshotFrame from './components/ScreenshotFrame.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ScreenshotFrame', ScreenshotFrame)
  }
}
