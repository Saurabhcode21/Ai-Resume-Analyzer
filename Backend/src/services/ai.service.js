const { GoogleGenAI } = require("@google/genai");

const interviewReportJsonSchema = {
    type: "object",
    properties: {
        matchScore: {
            type: "number",
            description: "A score between 0 to 100 indicating how well the candidate's profile matches the job description"
        },
        technicalQuestions: {
            type: "array",
            description: "Technical questions that can be asked in the interview along with their intention and model answer",
            items: {
                type: "object",
                properties: {
                    question: { type: "string", description: "The technical question" },
                    intention: { type: "string", description: "The intention of interviewer behind asking this question" },
                    answer: { type: "string", description: "How to answer this question, what points to cover" }
                },
                required: ["question", "intention", "answer"]
            }
        },
        behavioralQuestions: {
            type: "array",
            description: "Behavioral questions that can be asked in the interview along with intention and model answer",
            items: {
                type: "object",
                properties: {
                    question: { type: "string", description: "The behavioral question" },
                    intention: { type: "string", description: "The intention of interviewer behind asking this question" },
                    answer: { type: "string", description: "How to answer this question" }
                },
                required: ["question", "intention", "answer"]
            }
        },
        skillGaps: {
            type: "array",
            description: "List of skill gaps in the candidate's profile along with their severity",
            items: {
                type: "object",
                properties: {
                    skill: { type: "string", description: "The skill which the candidate is lacking" },
                    severity: { type: "string", enum: ["low", "medium", "high"], description: "The severity of the skill gap" }
                },
                required: ["skill", "severity"]
            }
        },
        preparationPlan: {
            type: "array",
            description: "Day-wise preparation plan for the candidate to follow",
            items: {
                type: "object",
                properties: {
                    day: { type: "number", description: "The day number starting from 1" },
                    focus: { type: "string", description: "The main focus of this day" },
                    tasks: {
                        type: "array",
                        items: { type: "string" },
                        description: "List of tasks to be done on this day"
                    }
                },
                required: ["day", "focus", "tasks"]
            }
        }
    },
    required: ["matchScore", "technicalQuestions", "behavioralQuestions", "skillGaps", "preparationPlan"]
};

const FALLBACK_MODELS = [
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite"
];

const RETRYABLE_STATUS_CODES = new Set([408, 429, 500, 502, 503, 504]);

function getModelCandidates() {
    const configured = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL.trim()] : [];
    return [...new Set([...configured, ...FALLBACK_MODELS].filter(Boolean))];
}

function getAiClient() {
    if (!process.env.GOOGLE_GENAI_API_KEY) {
        const err = new Error("GOOGLE_GENAI_API_KEY is not configured on the server.");
        err.statusCode = 500;
        throw err;
    }

    return new GoogleGenAI({
        apiKey: process.env.GOOGLE_GENAI_API_KEY,
        httpOptions: {
            retryOptions: {
                attempts: 2,
                initialDelay: 0.8,
                maxDelay: 3,
                expBase: 2,
                jitter: 1,
                httpStatusCodes: [...RETRYABLE_STATUS_CODES]
            }
        }
    });
}

function parseAiError(error) {
    let status = Number(error?.status || error?.code || error?.statusCode) || null;
    let rawMessage = error?.message || "Failed to generate interview report.";
    let apiStatus = null;

    if (typeof rawMessage === "string" && rawMessage.trim().startsWith("{")) {
        try {
            const parsed = JSON.parse(rawMessage);
            const nested = parsed?.error || parsed;
            if (!status && nested?.code) {
                status = Number(nested.code) || null;
            }
            if (nested?.status) {
                apiStatus = nested.status;
            }
            if (nested?.message) {
                rawMessage = nested.message;
            }
        } catch {
            // Keep original error message if it is not valid JSON
        }
    }

    const isRetryable =
        RETRYABLE_STATUS_CODES.has(status) ||
        apiStatus === "UNAVAILABLE" ||
        apiStatus === "RESOURCE_EXHAUSTED" ||
        /high demand|unavailable|overloaded|try again later|rate limit|quota/i.test(rawMessage);

    const isModelUnavailable =
        status === 404 ||
        apiStatus === "NOT_FOUND" ||
        /model.*not found|not supported for generateContent/i.test(rawMessage);

    let friendlyMessage = rawMessage;
    if (status === 503 || apiStatus === "UNAVAILABLE") {
        friendlyMessage = "The AI service is currently experiencing high demand across fallback models. Please try again in a few moments.";
    } else if (status === 429 || apiStatus === "RESOURCE_EXHAUSTED") {
        friendlyMessage = "AI rate limit or quota reached. Please wait a moment and try again.";
    }

    const validHttpStatus = status && status >= 400 && status <= 599 ? status : 500;

    return {
        statusCode: validHttpStatus,
        friendlyMessage,
        shouldFallback: isRetryable || isModelUnavailable
    };
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateInterviewReport({ resume, selfDescription, jobDescription }, aiClientOverride = null) {
    const ai = aiClientOverride || getAiClient();
    const prompt = `Generate a detailed interview preparation report for a candidate with the following details:
Resume:
${resume || "Not provided"}

Self Description:
${selfDescription || "Not provided"}

Job Description:
${jobDescription || "Not provided"}
`;

    const models = getModelCandidates();
    let lastParsedError = null;

    for (let i = 0; i < models.length; i++) {
        const model = models[i];
        try {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: interviewReportJsonSchema,
                }
            });

            const parsed = typeof response.text === "string" ? JSON.parse(response.text) : response.text;
            return parsed;
        } catch (error) {
            const parsedError = parseAiError(error);
            lastParsedError = parsedError;
            console.warn(`Gemini model "${model}" failed (${parsedError.statusCode}): ${error?.message || error}`);

            if (!parsedError.shouldFallback || i === models.length - 1) {
                const err = new Error(parsedError.friendlyMessage);
                err.statusCode = parsedError.statusCode;
                throw err;
            }

            // Brief jittered pause before trying the next fallback model
            await sleep(400 + Math.floor(Math.random() * 300));
        }
    }

    const fallbackErr = new Error(lastParsedError?.friendlyMessage || "Failed to generate interview report.");
    fallbackErr.statusCode = lastParsedError?.statusCode || 500;
    throw fallbackErr;
}

module.exports = generateInterviewReport;