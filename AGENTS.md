# Project Overview
A multi-agent workflow with three agents (Planner, Writer, Reviewer) that uses the Gemini API to draft and review formal business emails or short reports in Arabic or English. Live at https://multi-agent-workflow-5avy.onrender.com/

# Tech Stack
Node.js 24 (ES modules), Express 5, Postgres (Neon) with the pg library, Gemini API (gemini-3.5-flash-lite), HTML, CSS, vanilla JavaScript. Deployed on Render.

# Project Structure
- agents/planner.js: takes the user request and returns a structured plan.
- agents/writer.js: takes the request and the plan (plus reviewer feedback when revising) and writes a draft.
- agents/reviewer.js: reviews the draft and returns JSON: {"score": number (1-10), "strengths": string[], "issues": string[], "suggestions": string[]}.
- orchestrator.js: runs Planner -> Writer -> Reviewer, with at most 1 revision if the score is below 8.
- gemini.js: shared helper for Gemini API calls, with a 30-second timeout.
- db.js: Postgres connection and queries (create the runs table, save a run, read the last 10 runs).
- server.js: Express server with GET /health, POST /run (validation + rate limit, saves each run), GET /history, and static files.
- public/index.html: the web UI (Arabic RTL and English LTR).
- test.js: runs the workflow from the terminal on a sample request.

# Database
- Set DATABASE_URL (the Postgres connection string) in .env locally, and in the environment variables on Render. Use sslmode=verify-full in it.
- POST /run sends its response first and saves the run afterwards, so a slow database never delays the user.
- The server creates the table on startup if it does not exist:
  runs (id, request, final_draft, final_score, revised, result, created_at).
- final_score is rounded to a whole number. result holds the full workflow result as JSON, with the exact score.
- GET /history returns the last 10 runs as a JSON array, newest first. It works locally only and returns 404 on Render, because the live site has no login and the runs contain users' requests.

# Commands
- npm ci: install dependencies
- npm start: start the server on http://localhost:3000
- npm test: run the CLI test (node test.js en for English)

# Rules
- Keep the code clean, simple, and easy for a beginner to read.
- Never read, print, or change .env, and never hardcode API keys.
- Keep the maximum of 1 revision in orchestrator.js (protects the API quota).
- Keep the rate limit on POST /run and the input limit of 2000 characters.
- Show model output with textContent only, never innerHTML.
- Never hardcode DATABASE_URL, and use parameterized queries ($1, $2) only, never string concatenation.
- A database failure must never stop POST /run from returning its result. Log the error instead.
- Keep GET /history disabled on Render unless access control is added.
- Outside Render, the server must listen on 127.0.0.1 only.
- Keep the notice in public/index.html that requests and results are saved.
- Do not add new packages without asking first.
- Always start with a plan and wait for approval before editing files.