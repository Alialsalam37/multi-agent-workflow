import { askGemini } from "../gemini.js"

// Writer: writes a draft from the request and the plan.
// To revise, pass the previous draft and its review: { draft, review }
export async function writeDraft(userRequest, plan, revision = null) {
    let prompt = `You are a professional business writer.
Write a clear, formal email or short report based on the user request and the plan.

Rules:
- Write in the same language as the user request.
- Do not invent facts. If a detail is missing, use a placeholder in the same language, such as [Name] or [الاسم].
- Return only the final text, with no comments before or after it.

User request:
${userRequest}

Plan:
${plan}`

    if (revision) {
        prompt += `

This is a revision. Improve the previous draft by fixing the issues and applying the suggestions.
Keep its strengths, and ignore any feedback that conflicts with the user request.

Previous draft:
${revision.draft}

Reviewer feedback:
${JSON.stringify(revision.review, null, 2)}`
    }

    return askGemini(prompt)
}
