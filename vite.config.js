import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        /* Split the vendors that change on a different cadence than our code,
           so a site deploy doesn't invalidate 700 KB of Firebase for everyone.
           Firebase is by far the largest and the least frequently updated. */
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          /* No rule for Firebase any more. Every use of it on this site is now
             behind a dynamic import (an interaction, or a post-paint fetch), so
             Rollup splits it by what each entry point actually pulls in:
             Firestore for the QR/manifest reads, Auth for the booking OTP, AI +
             App Check for the chat. Forcing one 'firebase' chunk meant a single
             QR lookup downloaded the AI SDK and reCAPTCHA too. */
          if (id.includes('/react-dom/') || id.includes('/react/') ||
              id.includes('/scheduler/')) return 'react';
          if (id.includes('react-router')) return 'router';
          /* No rule for react-markdown: Rollup already isolates it behind the
             lazy legal/privacy routes. Naming it as a manual chunk made it a
             shared static dependency that every page then modulepreloaded. */
        },
      },
    },
  },
})
