import { askGemini } from "../gemini.js"

// Planner: turns the user request into a short, structured plan.
export async function createPlan(userRequest) {
    const prompt = `You are a planning assistant for formal business writing.
Read the user request and write a short plan for the writer. Do not write the email or report itself.

Use exactly this structure:
Goal: <what the text should achieve>
Tone: <the tone to use>
Language: <the language of the user request: Arabic or English>
Format: <email or short report>
Key points:
- <point>
- <point>

Use only information from the user request. Do not invent names, dates or numbers.

User request:
${userRequest}`

    return askGemini(prompt)
}
