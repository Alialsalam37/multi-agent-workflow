import "dotenv/config"
import { runWorkflow } from "./orchestrator.js"

const samples = {
    ar: "اكتب بريدًا رسميًا إلى أحد العملاء للاعتذار عن تأخر تسليم المشروع لمدة أسبوع بسبب مشكلة تقنية، مع تأكيد موعد التسليم الجديد يوم الأحد القادم واقتراح اجتماع قصير لمناقشة التفاصيل.",
    en: "Write a formal email to a client apologizing for a one-week project delay caused by a technical issue. Confirm the new delivery date is next Sunday and suggest a short meeting to discuss the details."
}

function printSection(title, content) {
    console.log(`\n========== ${title} ==========`)
    console.log(content)
}

function printReview(title, review) {
    printSection(title, `Score: ${review.score}/10\n${JSON.stringify(review, null, 2)}`)
}

// "node test.js" uses the Arabic sample, "node test.js en" the English one.
const language = process.argv[2] === "en" ? "en" : "ar"
const userRequest = samples[language]

try {
    printSection("USER REQUEST", userRequest)
    console.log("\nRunning the agents, please wait...")

    const result = await runWorkflow(userRequest)

    printSection("PLANNER: PLAN", result.plan)
    printSection("WRITER: INITIAL DRAFT", result.initialDraft)
    printReview("REVIEWER: INITIAL REVIEW", result.initialReview)
    printSection("REVISION RAN?", result.revised ? "Yes" : "No, the first draft passed the review")

    if (result.revised) {
        printSection("WRITER: FINAL DRAFT", result.finalDraft)
        printReview("REVIEWER: FINAL REVIEW", result.finalReview)
    } else {
        console.log("The initial draft and review above are also the final ones.")
    }
} catch (error) {
    console.error("\nWorkflow failed:", error.message)
    process.exitCode = 1
}
