# Deploying UEP Labs on Hostinger

The app is a normal Next.js server. A Hostinger plan that runs **Node.js apps** is enough, so a VPS is not needed. A VPS also works, but you would have to set it up yourself.

## What the server needs

- **Node.js 22** (Next.js 16 needs at least 20.9).
- Build command `npm run build` (it runs `next build --webpack`, because the build server cannot run Next's native compiler), start command `npm start`. Hostinger sets `PORT` itself.
- **A disk the app can write to.** Lessons are cached in `.cache/lessons/`, and the audio and pictures of each lesson are saved under `public/audio/` and `public/lesson-media/`. They are served through `/api/files/...`, because `next start` serves only the files that existed at build time. A redeploy may clear this cache; the lessons are then made again.
- **ffmpeg (optional).** With it, lesson audio is compressed to AAC. Without it, the WAV files are kept, which is about four times bigger but works.
- **No PhET download.** `public/phet/` (370 MB) is not uploaded, so the labs load from phet.colorado.edu.

## Keys

Set these two as **environment variables** in the app's settings in hPanel. Never put them in a file in the repository.

| Name | Where it comes from |
| :--- | :--- |
| `GEMINI_API_KEY` | aistudio.google.com/apikey |
| `HUMAIN_VOICE_API_KEY` | console.voice.humain.com (needs the `tts` scope) |

The keys stay on the server. The browser never sees them, so testers in any country use the app normally. Gemini is called from the server's region, not the tester's.

After you add or change a variable, restart the app, or deploy it again.

## Steps in hPanel

1. Go to Websites, add a website, and pick the Node.js app type.
2. Choose the source:
   - the GitHub repository and its branch (the branch must be pushed);
   - or a zip of the project without `node_modules`, `.next`, `.cache`, `public/phet`, `video/raw` or `.env.local`.
3. Pick Node 22, then set the build command (`npm run build`) and the start command (`npm start`).
4. Add the two environment variables, then deploy.
5. Open the site and ask a question. The first lesson takes about 25 seconds. Asking the same question again returns at once from the cache.

## Settings the testers see

The account menu has only the voice, sound and on-screen text.

- **Model:** fixed to Gemini 4 Hydrogen on low effort.
- **Level:** worked out from the question.
- **Demo lessons and labs:** in the sidebar.
