<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/9cb0e2f6-beee-4ae8-bcd4-6a4ca70be42c

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy to Netlify

Connect the repository to Netlify and let Netlify build it using `netlify.toml`. The build publishes `dist` and deploys the API function from `netlify/functions`. Do not deploy only the `dist` folder manually, because that does not include the API function required by the catalog.

## Deploy to Vercel

Import the repository into Vercel. The `vercel.json` configuration builds the Vite app from `dist`, routes API requests through `api/ziyouz/[...path].ts`, and rewrites client-side routes to `index.html`.
