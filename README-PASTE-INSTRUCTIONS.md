# Quantumelodic + ElevenLabs landing page build

## 1. React landing page
Replace your current `michaelanticoli-landing.jsx` / React component file with:

`michaelanticoli-landing-VERIFIED.jsx`

The front end calls:

`/.netlify/functions/generate-quantumelodic-song`

## 2. Netlify function
Create this file in your project:

`netlify/functions/generate-quantumelodic-song.js`

Paste the included function code there.

## 3. ElevenLabs API key
Do NOT put the key in React.

In Netlify:

Site settings → Environment variables → Add variable

Name:

`ELEVENLABS_API_KEY`

Value:

Your ElevenLabs API key.

Then redeploy the site.

## 4. Important endpoint note
The function currently calls:

`https://api.elevenlabs.io/v1/music`

If ElevenLabs shows a different current music-generation endpoint in your dashboard/docs, change only the URL inside `generate-quantumelodic-song.js`. Keep the React file the same.

## 5. How you know it is real
The result card only displays after the backend returns:

- `quantumelodicEngineUsed: true`
- `elevenLabsUsed: true`
- an `audioUrl`
- a request ID / receipt

If any of those are missing, the page shows an error instead of pretending.
