<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/adc4735d-74d4-461e-b652-8298ce343cea

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## PWA & Offline Music

MUSIQ is a PWA. After the first load:

- Import audio with **Import Music**. Files are copied into the browser's private
  storage on that device (IndexedDB); nothing is uploaded to a server.
- The app shell, icons, and artwork are cached by `public/sw.js`, so the library
  and playback work offline after the app has loaded once.
- Use **Install MUSIQ** (or **Share → Add to Home Screen** on iPhone/iPad) from the
  Import Music screen.
- Choose **Keep music protected** to request persistent storage. Browsers may
  still evict site data under extreme storage pressure; clearing site data
  deletes imported tracks.
- Media controls on the lock screen / Bluetooth devices are provided through the
  Media Session API where the browser supports it.

PWA installation and offline caching require a secure context: HTTPS or
localhost. A plain `http://192.168.x.x:3000` address on a phone is not secure
enough for a service worker, so deploy the app (for example on Vercel) or use an
HTTPS tunnel when testing on a mobile device.
