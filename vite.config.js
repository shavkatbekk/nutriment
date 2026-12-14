import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Lets tunnels (ngrok, cloudflared) serve the dev build to Telegram over HTTPS.
    allowedHosts: true,
  },
})
