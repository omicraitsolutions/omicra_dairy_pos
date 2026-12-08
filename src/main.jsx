import { createRoot } from 'react-dom/client'
import { registerServiceWorker } from './pwa/pwa'
import App from './App'

registerServiceWorker()
createRoot(document.getElementById('root')).render(<App />)
