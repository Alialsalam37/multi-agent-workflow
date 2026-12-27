import { askGemini } from "../gemini.js"

// Reviewer: scores the draft and returns { score, strengths, issues, suggestions }.
export async function reviewDraft(userRequest, draft) {
    const prompt = `You are a strict reviewer of formal business writing.
Review the draft against the user request. Check that it is complete, accurate, clear,
formal in tone, and written in the same language as the request.
Placeholders such as [Name] are correct when the request does not give that detail.

Return only valid JSON in this shape:
{
  "score": <number from 1 to 10>,
  "strengths": [<strings>],
  "issues": [<strings>],
  "suggestions": [<strings>]
}
Write the strings in the same language as the user request.

User request:
${userRequest}

Draft:
${draft}`

    const text = await askGemini(prompt, { json: true })
    return parseReview(text)
}

// Turns the reviewer's text into an object and checks its fields.
export function parseReview(text) {
    // Keep only the text from the first { to the last }.
    // This removes markdown code fences such as ```json ... ```
    const jsonText = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)

    let review
    try {
        review = JSON.parse(jsonText)
    } catch {
        throw new Error(`Reviewer did not return valid JSON:\n${text}`)
    }

    const { score, strengths, issues, suggestions } = review

    if (typeof score !== "number" || score < 1 || score > 10) {
        throw new Error(`Reviewer score must be a number from 1 to 10, but got: ${score}`)
    }
    if (![strengths, issues, suggestions].every(isStringArray)) {
        throw new Error("Reviewer strengths, issues and suggestions must be lists of strings")
    }

    return { score, strengths, issues, suggestions }
}

function isStringArray(value) {
    return Array.isArray(value) && value.every((item) => typeof item === "string")
}
