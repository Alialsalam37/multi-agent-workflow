# Project Overview
A multi-agent workflow with three agents (Planner, Writer, Reviewer) that uses the Gemini API to draft and review formal business emails or short reports in Arabic or English. Live at https://multi-agent-workflow-5avy.onrender.com/

# Tech Stack
Node.js 24 (ES modules), Express 5, Gemini API (gemini-3.5-flash-lite), HTML, CSS, vanilla JavaScript. Deployed on Render.

# Project Structure
- agents/planner.js: takes the user request and returns a structured plan.
- agents/writer.js: takes the request and the plan (plus reviewer feedback when revising) and writes a draft.
- agents/reviewer.js: reviews the draft and returns JSON: {"score": number (1-10), "strengths": string[], "issues": string[], "suggestions": string[]}.
- orchestrator.js: runs Planner -> Writer -> Reviewer, with at most 1 revision if the score is below 8.
- gemini.js: shared helper for Gemini API calls, with a 30-second timeout.
- server.js: Express server with GET /health, POST /run (validation + rate limit), and static files.
- public/index.html: the web UI (Arabic RTL and English LTR).
- test.js: runs the workflow from the terminal on a sample request.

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
- Do not add new packages without asking first.
- Always start with a plan and wait for approval before editing files.