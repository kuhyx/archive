import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { agentReadyPlugin } from './src/site/plugin.js';

// agentReadyPlugin emits the static pages, markdown mirrors, 404 page and
// discovery files next to the game bundle.
export default defineConfig({
  plugins: [react(), agentReadyPlugin()],
  server: { port: 5173, open: true },
});
