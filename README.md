# VoiceCanvas AI

VoiceCanvas AI is a JavaScript web app for **Text to Speech**, **Speech to Text**, and **Text to Visuals**. Its core tools use browser capabilities and local code. Text visuals are generated with the built-in SVG template studio; optional Gemini enhancements are limited to speech and text features.

## Features

### 1. Text to Speech

- Read text aloud using the browser's Web Speech API (`speechSynthesis`).
- Choose an installed browser voice and adjust speaking rate and pitch.
- Play, pause, resume, and stop playback, with sentence highlighting.
- Copy or download the source text.
- Create short, bullet, or detailed summaries locally using an extractive sentence-ranking algorithm.
- Optionally use Gemini for AI summaries and downloadable WAV speech. The server currently limits each WAV request to 3,000 characters.

**Technologies:** React hooks and components; browser `speechSynthesis` and `SpeechSynthesisUtterance`; local JavaScript summarization utilities; optional Gemini TTS and text models through `@google/genai`.

### 2. Speech to Text

- Transcribe live microphone speech using browser speech-recognition APIs.
- Select a recognition language, view interim words, and pause, resume, or stop dictation.
- Edit, copy, and download the transcript, or send it to the Text to Speech page.
- Optionally upload an audio file for Gemini transcription.

**Technologies:** React; browser `SpeechRecognition` / `webkitSpeechRecognition`; browser microphone permissions and audio-file upload; optional Gemini transcription through `@google/genai`.

### 3. Text to Visuals

- Turn a prompt into a configurable, template-based SVG visual.
- Adjust visual style, layout, palette, aspect ratio, headline, and variation seed.
- The full prompt is wrapped and scaled into the template caption instead of being cut off. Download the complete visual as SVG or export it as PNG in the browser.

**Technologies:** React; the project's own JavaScript SVG template generator; browser SVG, Blob, Canvas, and download APIs. Visual generation is local and does not call an image-generation API.

### Shared workspace features

- Recent session history for speech, transcripts, and visuals.
- Light and dark themes, responsive navigation, and settings.
- `sessionStorage` for current-session history and `localStorage` for the theme.
- Status endpoint reports available integrations without returning secret values.

## Tech Stack and Libraries

| Area | Technology |
| --- | --- |
| Frontend | React 19, React DOM 19, JavaScript and JSX |
| Development server and bundler | Vite 8, `@vitejs/plugin-react` |
| Styling | Tailwind CSS 4, `@tailwindcss/vite`, project CSS |
| Icons | `lucide-react` |
| Backend | Node.js, Express 4 |
| Environment variables | `dotenv` |
| Optional Gemini text and speech integration | `@google/genai` |
| Speech, graphics, and storage | Browser Web Speech APIs, SVG, Canvas, `localStorage`, and `sessionStorage` |

No image-generation API or external image-provider credentials are used. Visuals are created by the local SVG template engine.

## Optional Gemini Enhancements

The browser-native speech tools, local summarizer, and SVG template generator work without API keys. Add a Gemini key to the server-side `.env` file to enable:

- AI text summaries (`gemini-helium`)
- Downloadable WAV speech (`gemini-3.8-flash-lite-tts`)
- Uploaded audio transcription (`gemini-3.5-transcribe`)

```env
GEMINI_API_KEY="your_gemini_api_key"
```

WAV requests are limited to 3,000 characters per clip. Live browser TTS and local summaries continue to work without Gemini.

Keep the key in the server `.env` file; do not put it in frontend code or commit `.env`. `.env.example` lists the optional Gemini variable.

## Getting Started

Install dependencies and run the Express + Vite development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If npm reports a peer-dependency conflict for the versions in the project manifest, install with:

```bash
npm install --legacy-peer-deps
```

Optional: copy `.env.example` to `.env` and add a Gemini key if you want its text or speech features. Restart the server after changing environment variables.

Build and run the production app:

```bash
npm run build
npm start
```

## Deploy to GitHub and Render

1. Push the project to a GitHub repository. The root `.gitignore` excludes `.env`, `node_modules`, and `dist`; keep API keys out of Git.
2. In Render, choose **New → Blueprint**, connect the GitHub repository, and apply the included `render.yaml`.
3. Render installs the locked dependencies, builds the Vite frontend, and starts the Express server in production mode. The server serves both the app and its API.
4. `render.yaml` asks Render to configure `GEMINI_API_KEY` as a secret. Set it in Render's environment settings if you want Gemini summaries, WAV speech, and audio transcription. Leave it unset if you only need browser speech and SVG templates.
5. Wait for the deployment health check at `/api/status` to pass, then open the Render URL.

The Render service uses Node.js 22, runs `npm ci --legacy-peer-deps && npm run build`, and starts with `npm start`. Render supplies the `PORT` variable; the Express server listens on it.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/status` | Check which optional integrations are configured |
| `POST` | `/api/text/summarize` | Gemini text summary |
| `POST` | `/api/speech/tts` | Gemini speech synthesis |
| `POST` | `/api/speech/transcribe` | Gemini audio transcription |

## Project Structure

```text
voicecanvas-ai/
├── index.html
├── metadata.json
├── package.json
├── vite.config.js
├── .env.example
├── README.md
├── server/
│   ├── server.js
│   ├── routes/
│   │   ├── statusRoutes.js
│   │   ├── speechRoutes.js
│   │   └── textRoutes.js
│   └── services/
│       └── geminiService.js
└── src/
    ├── main.jsx
    ├── index.css
    ├── App.jsx
    ├── components/
    ├── pages/
    │   ├── TextToSpeech.jsx
    │   ├── SpeechToText.jsx
    │   └── TextToVisuals.jsx
    ├── services/
    │   ├── speechService.js
    │   ├── imageService.js
    │   ├── textService.js
    │   └── svgGenerator.js
    └── utils/
        └── textHelpers.js
```

## Limitations

- Browser TTS plays through the device and does not provide an audio file for download. Downloadable WAV requires the optional Gemini integration.
- Live dictation support depends on browser implementation of `SpeechRecognition` / `webkitSpeechRecognition`; Chrome and Edge generally provide the best support. Microphone use requires permission and a secure context such as HTTPS or `localhost`.
- SVG template visuals are generated locally from layouts and styles. They are not photorealistic AI images.
- Optional Gemini text and speech features require a working key and are subject to Gemini's model availability and rate limits.
