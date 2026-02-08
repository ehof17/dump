import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    hmr: {
      host: "game.elijah-hoffman.org",
      protocol: "wss",  // use "wss" if you later add HTTPS
      clientPort: 80,        // browser talks to 80, Nginx proxies to 5173
    },
  },
})
