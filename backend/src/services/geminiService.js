
const { GoogleGenAI, Type } = require("@google/genai");
const { z } = require("zod");

const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const ai = env.geminiApiKey
    ? new GoogleGenAI({ apiKey: env.geminiApiKey })
    : null;

// GEMINI RESPONSE SCHEMA
const responseSchema = {
    type: Type.OBJECT,

    required: [
        "atsScore",
        "scoreBreakdown",
        "issues",
        "strengths",
        "bulletRewrites",
        "keywordsPresent",
        "keywordsMissing",
        "summary",
    ],

    properties: {
        atsScore: {
            type: Type.NUMBER,
            description: "ATS readiness score from 0 to 100"
        },

        scoreBreakdown: {
            type: Type.OBJECT,
            required: ["keywords", "formatting", "impact", "clarity"],
            properties: {
                keywords: { type: Type.NUMBER, description: "0-25" },
                formatting: { type: Type.NUMBER, description: "0-25" },
                impact: { type: Type.NUMBER, description: "0-25" },
                clarity: { type: Type.NUMBER, description: "0-25" },
            },
        },

        issues: {
            type: Type.ARRAY,
            description: "Exactly 5 prioritized issues",
            items: {
                type: Type.OBJECT,
                required: ["title", "severity", "explanation", "fix"],
                properties: {
                    title: { type: Type.STRING },
                    severity: {
                        type: Type.STRING,
                        enum: ["low", "medium", "high"]
                    },
                    explanation: { type: Type.STRING },
                    fix: { type: Type.STRING },
                },
            },
        },

        strengths: {
            type: Type.ARRAY,
            description: "Exactly 5 resume strengths",
            items: {
                type: Type.OBJECT,
                required: ["title", "evidence"],
                properties: {
                    title: { type: Type.STRING },
                    evidence: { type: Type.STRING },
                },
            },
        },

        bulletRewrites: {
            type: Type.ARRAY,
            description: "5 to 10 improved resume bullet points",
            items: {
                type: Type.OBJECT,
                required: ["original", "improved", "reason"],
                properties: {
                    original: { type: Type.STRING },
                    improved: { type: Type.STRING },
                    reason: { type: Type.STRING },
                },
            },
        },

        keywordsPresent: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        },

        keywordsMissing: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        },

        summary: {
            type: Type.STRING,
            description: "One short paragraph giving the overall resume verdict"
        },
    },
};

// ZOD VALIDATION SCHEMA
const analysisValidator = z.object({
    atsScore: z.number().min(0).max(100),

    scoreBreakdown: z.object({
        keywords: z.number().min(0).max(25),
        formatting: z.number().min(0).max(25),
        impact: z.number().min(0).max(25),
        clarity: z.number().min(0).max(25),
    }),

    issues: z.array(
        z.object({
            title: z.string(),
            severity: z.enum(["low", "medium", "high"]),
            explanation: z.string(),
            fix: z.string(),
        })
    ).length(5),

    strengths: z.array(
        z.object({
            title: z.string(),
            evidence: z.string(),
        })
    ).length(5),

    bulletRewrites: z.array(
        z.object({
            original: z.string(),
            improved: z.string(),
            reason: z.string(),
        })
    ).min(5).max(10),

    keywordsPresent: z.array(z.string()).default([]),

    keywordsMissing: z.array(z.string()).default([]),

    summary: z.string(),
});

// BUILD PROMPT
function buildPrompt({ rawText, targetRole }) {
    return [
        "You are a senior technical recruiter and ATS expert reviewing a resume.",

        targetRole
            ? `Target role: ${targetRole}.`
            : "No specific target role was provided. Assess the role the candidate appears to be targeting.",

        "",

        "Score the resume from 0 to 100 based on ATS readiness.",
        "Evaluate keyword matching, formatting, quantified impact, and clarity.",

        "Return exactly 5 prioritized issues.",
        "Return exactly 5 standout strengths.",
        "Return 5 to 10 weak resume bullets rewritten to be stronger and ATS-friendly.",

        "Each issue must include title, severity, explanation, and fix.",
        "Each strength must include title and evidence.",
        "Each bullet rewrite must include original, improved, and reason.",

        "Preserve the original meaning of every rewritten bullet.",
        "Never invent achievements, numbers, skills, or experience.",
        "Identify keywords present and missing for the target role.",
        "Be specific and evidence-based.",

        "",
        "RESUME TEXT:",
        "--------------------",
        rawText,
        "--------------------",
    ].join("\n");
}

// CALL GEMINI API
async function callGemini(prompt) {
    if (!ai) {
        throw ApiError.internal(
            "GEMINI_API_KEY is not configured on the server."
        );
    }

    const result = await ai.models.generateContent({
        model: env.geminiModel,

        contents: [
            {
                role: "user",
                parts: [{ text: prompt }]
            }
        ],

        config: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.4,
        },
    });

    const responseText =
        typeof result.text === "function"
            ? result.text()
            : result.text;

    if (!responseText) {
        throw new Error("Empty response from Gemini");
    }

    return {
        text: responseText,
        usage: result.usageMetadata || {},
    };
}

// ANALYZE RESUME
async function analyzeResume({ rawText, targetRole }) {
    if (!ai) {
        throw ApiError.internal(
            "GEMINI_API_KEY is not configured on the server."
        );
    }

    if (!rawText || typeof rawText !== "string") {
        throw ApiError.internal("Resume text is missing or invalid.");
    }

    const prompt = buildPrompt({ rawText, targetRole });

    let lastErr;

    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const { text, usage } = await callGemini(prompt);

            const parsed = JSON.parse(text);

            const validated = analysisValidator.parse(parsed);

            return {
                analysis: validated,
                model: env.geminiModel,
                promptTokens: usage.promptTokenCount ?? 0,
                responseTokens: usage.candidatesTokenCount ?? 0,
            };

        } catch (err) {
            lastErr = err;

            console.error(
                `Gemini analysis attempt ${attempt} failed:`,
                err.message
            );

            if (attempt === 2) {
                break;
            }
        }
    }

    throw ApiError.internal(
        `Gemini analysis failed: ${lastErr?.message || "Unknown error"}`
    );
}

module.exports = { analyzeResume };
