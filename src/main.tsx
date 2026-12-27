import '@fontsource-variable/overpass/wght.css'
import '@preact/signals'
import { render } from 'preact'
import { App } from './app/App'
import './style.css'

render(<App />, document.getElementById('app')!)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
}
