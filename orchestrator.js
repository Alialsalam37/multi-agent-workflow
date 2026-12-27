import { createPlan } from "./agents/planner.js"
import { writeDraft } from "./agents/writer.js"
import { reviewDraft } from "./agents/reviewer.js"

const PASSING_SCORE = 8

// Runs Planner -> Writer -> Reviewer, with at most one revision.
export async function runWorkflow(userRequest) {
    const plan = await createPlan(userRequest)
    const initialDraft = await writeDraft(userRequest, plan)
    const initialReview = await reviewDraft(userRequest, initialDraft)

    // Without a revision, the first draft and review are also the final ones.
    let finalDraft = initialDraft
    let finalReview = initialReview
    const revised = initialReview.score < PASSING_SCORE

    if (revised) {
        finalDraft = await writeDraft(userRequest, plan, {
            draft: initialDraft,
            review: initialReview
        })
        finalReview = await reviewDraft(userRequest, finalDraft)
    }

    return { plan, initialDraft, initialReview, revised, finalDraft, finalReview }
}
