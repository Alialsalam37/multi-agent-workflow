import "dotenv/config"
import path from "node:path"
import express from "express"
import { runWorkflow } from "./orchestrator.js"
import { createRunsTable, saveRun, getRecentRuns } from "./db.js"

const PORT = process.env.PORT || 3000
// Render needs 0.0.0.0. Elsewhere, only this computer can connect, because /history has no login.
const HOST = process.env.RENDER ? "0.0.0.0" : "127.0.0.1"
const MAX_REQUEST_LENGTH = 2000
const RATE_LIMIT_MAX = 10
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000

const app = express()
app.disable("x-powered-by")
app.use(express.json())
app.use(express.static(path.join(import.meta.dirname, "public")))

app.get("/health", (req, res) => {
    res.json({ status: "ok", project: "multi-agent-workflow" })
})

// Invalid input is rejected first, so it does not use up the rate limit.
app.post("/run", validateRequest, limitRate, async (req, res) => {
    const { request } = req.body
    const result = await runWorkflow(request)

    // Answer first, so a slow or failed save never affects the user.
    res.json(result)

    try {
        await saveRun(request, result)
    } catch (error) {
        logDatabaseError("Saving the run", error)
    }
})

// Local only. The live site has no login, so there anyone could read other users' requests.
if (!process.env.RENDER) {
    app.get("/history", async (req, res) => {
        try {
            res.json(await getRecentRuns())
        } catch (error) {
            logDatabaseError("Reading the history", error)
            res.status(503).json({ error: "The run history is not available right now." })
        }
    })
}

app.use((req, res) => {
    res.status(404).json({ error: "Not found." })
})

// Express recognises an error handler by its four parameters.
app.use((error, req, res, next) => {
    // Details stay in the server log. The client only gets a safe message.
    console.error(`${req.method} ${req.path} failed:`, error.message)
    if (res.headersSent) return next(error)

    const { status, message } = describeError(error)
    res.status(status).json({ error: message })
})

// The app still works without the database, so a failure here does not stop the server.
try {
    await createRunsTable()
} catch (error) {
    logDatabaseError("Creating the runs table", error)
}

app.listen(PORT, HOST, (error) => {
    if (error) throw error
    console.log(`Server running on http://localhost:${PORT}`)
})

// Some connection errors have an empty message and only a code, such as ECONNREFUSED.
function logDatabaseError(action, error) {
    console.error(`${action} failed:`, error.message || error.code)
}

function validateRequest(req, res, next) {
    const request = req.body?.request

    if (typeof request !== "string" || !request.trim()) {
        return res.status(400).json({ error: "Please enter a request." })
    }
    if (request.length > MAX_REQUEST_LENGTH) {
        return res.status(400).json({ error: `The request must be ${MAX_REQUEST_LENGTH} characters or fewer.` })
    }
    next()
}

// Client IP -> { count, resetAt }. Kept in memory, so a restart clears it.
const visits = new Map()

function limitRate(req, res, next) {
    const now = Date.now()
    for (const [ip, visit] of visits) {
        if (visit.resetAt <= now) visits.delete(ip)
    }

    const ip = getClientIp(req)
    const visit = visits.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS }

    if (visit.count >= RATE_LIMIT_MAX) {
        const seconds = Math.ceil((visit.resetAt - now) / 1000)
        res.set("Retry-After", String(seconds))
        return res.status(429).json({
            error: `Too many requests. Please try again in ${Math.ceil(seconds / 60)} minute(s).`
        })
    }

    visit.count++
    visits.set(ip, visit)
    next()
}

// On Render, every request arrives through a proxy, so the socket address is not the client.
// Cloudflare, in front of Render, puts the client address in CF-Connecting-IP.
// Elsewhere that header is ignored, because any client could fake it.
function getClientIp(req) {
    return (process.env.RENDER && req.get("CF-Connecting-IP")) || req.ip
}

function describeError(error) {
    if (error.type === "entity.parse.failed") {
        return { status: 400, message: "The request body is not valid JSON." }
    }
    if (error.type === "entity.too.large") {
        return { status: 400, message: `The request must be ${MAX_REQUEST_LENGTH} characters or fewer.` }
    }
    if (error.name === "TimeoutError") {
        return { status: 504, message: "The AI service took too long to respond. Please try again." }
    }
    if (error.status >= 400 && error.status < 500) {
        return { status: error.status, message: "The request could not be processed." }
    }
    return { status: 500, message: "The agents could not complete the request. Please try again later." }
}
