import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { router } from './app/router'
import { AppProviders } from './app/providers'
import { startAudioMaintenance } from './audio/offline'
import { startHomeScreenCapture } from './pwa/home-screen-capture'
import { startServiceWorker } from './register-sw'
import './styles.css'

startServiceWorker()
startHomeScreenCapture()
void startAudioMaintenance()

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
}
