import pg from "pg"

const TIMEOUT_MS = 5_000
const HISTORY_LIMIT = 10

// The pool opens a connection only when a query needs one.
const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: TIMEOUT_MS,
    query_timeout: TIMEOUT_MS
})

// The database may close an idle connection. Without this handler, that would crash the server.
pool.on("error", (error) => {
    console.error("Database connection lost:", error.message)
})

// Creates the runs table the first time the server starts.
export async function createRunsTable() {
    await runQuery(`
        CREATE TABLE IF NOT EXISTS runs (
            id SERIAL PRIMARY KEY,
            request TEXT NOT NULL,
            final_draft TEXT NOT NULL,
            final_score INTEGER NOT NULL,
            revised BOOLEAN NOT NULL,
            result JSONB NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    `)
}

// Saves one finished workflow run.
export async function saveRun(request, result) {
    // The score can be a decimal such as 7.5, but the column only takes whole numbers.
    // The exact score is still kept inside the result column.
    const finalScore = Math.round(result.finalReview.score)

    await runQuery(
        `INSERT INTO runs (request, final_draft, final_score, revised, result)
         VALUES ($1, $2, $3, $4, $5)`,
        [request, result.finalDraft, finalScore, result.revised, JSON.stringify(result)]
    )
}

// Returns the latest runs, newest first.
export async function getRecentRuns() {
    const { rows } = await runQuery(
        "SELECT * FROM runs ORDER BY created_at DESC, id DESC LIMIT $1",
        [HISTORY_LIMIT]
    )
    return rows
}

// Values always go in the separate list, never inside the SQL text.
async function runQuery(sql, values = []) {
    if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL is missing in .env")
    }
    return pool.query(sql, values)
}
