import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-auto';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter()
    })
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ['.style.dev', '.agent37.app']
  }
});
