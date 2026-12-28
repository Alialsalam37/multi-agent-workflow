const MODEL = "gemini-3.5-flash-lite"
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`
const TIMEOUT_MS = 30_000

// Sends a prompt to Gemini and returns the text of its answer.
// Pass { json: true } to ask Gemini to answer in JSON.
export async function askGemini(prompt, { json = false } = {}) {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing in .env")
    }

    const body = {
        contents: [{ role: "user", parts: [{ text: prompt }] }]
    }
    if (json) {
        body.generationConfig = { responseMimeType: "application/json" }
    }

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS)
    }).catch(explainTimeout)

    // If the error body is not JSON, fall back to an empty object.
    // A timeout can also happen here, while the body is still arriving.
    const data = await response.json().catch((error) => {
        if (error.name === "TimeoutError") explainTimeout(error)
        return {}
    })
    if (!response.ok) {
        throw new Error(data.error?.message || `Gemini API request failed (status ${response.status})`)
    }

    // An answer can have several parts. Skip the model's "thought" parts.
    const candidate = data.candidates?.[0]
    const parts = candidate?.content?.parts || []
    const text = parts
        .filter((part) => part.text && !part.thought)
        .map((part) => part.text)
        .join("")
        .trim()

    // "STOP" means Gemini finished normally. Anything else is incomplete.
    if (!text || candidate.finishReason !== "STOP") {
        const reason = candidate?.finishReason || data.promptFeedback?.blockReason || "unknown"
        throw new Error(`Gemini did not return a complete answer (reason: ${reason})`)
    }

    return text
}

// Gives timeouts a readable message and rethrows every error.
// The name stays "TimeoutError" so that server.js can recognise it.
function explainTimeout(error) {
    if (error.name !== "TimeoutError") throw error

    const timeout = new Error(`Gemini did not respond within ${TIMEOUT_MS / 1000} seconds`)
    timeout.name = "TimeoutError"
    throw timeout
}
