import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/frappe-gantt/' : '/',
  server: {
    port: 3000,
    open: true
  }
});
