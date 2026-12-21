
const { GoogleGenAI, Type } = require("@google/genai");
const { z } = require("zod");

const env = require("../config/env");

const ai = env.geminiApiKey
    ? new GoogleGenAI({ apiKey: env.geminiApiKey })
    : null;

// Gemini structured response schema
const linkSchema = {
    type: Type.OBJECT,
    required: ["label", "url"],
    properties: {
        label: { type: Type.STRING },
        url: { type: Type.STRING },
    },
};

const resumeSchema = {
    type: Type.OBJECT,
    required: [
        "basics", "summary", "experience", "education",
        "skills", "projects", "certifications",
        "languages", "interests",
    ],
    properties: {
        basics: {
            type: Type.OBJECT,
            required: ["name", "title", "location", "email", "phone", "links"],
            properties: {
                name: { type: Type.STRING },
                title: { type: Type.STRING },
                location: { type: Type.STRING },
                email: { type: Type.STRING },
                phone: { type: Type.STRING },
                links: { type: Type.ARRAY, items: linkSchema },
            },
        },
        summary: { type: Type.STRING },
        experience: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                required: ["company", "role", "location", "period", "bullets"],
                properties: {
                    company: { type: Type.STRING },
                    role: { type: Type.STRING },
                    location: { type: Type.STRING },
                    period: { type: Type.STRING },
                    bullets: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                },
            },
        },
        education: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                required: ["degree", "school", "period"],
                properties: {
                    degree: { type: Type.STRING },
                    school: { type: Type.STRING },
                    location: { type: Type.STRING },
                    period: { type: Type.STRING },
                    details: { type: Type.STRING },
                },
            },
        },
        skills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
        },
        projects: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                required: ["name", "description"],
                properties: {
                    name: { type: Type.STRING },
                    description: { type: Type.STRING },
                    tech: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                    links: {
                        type: Type.ARRAY,
                        items: linkSchema,
                    },
                },
            },
        },
        certifications: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                required: ["name"],
                properties: {
                    name: { type: Type.STRING },
                    issuer: { type: Type.STRING },
                    year: { type: Type.STRING },
                },
            },
        },
        languages: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
        },
        interests: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
        },
    },
};

// Validate Gemini response
const validator = z.object({
    basics: z.object({
        name: z.string().default(""),
        title: z.string().default(""),
        location: z.string().default(""),
        email: z.string().default(""),
        phone: z.string().default(""),
        links: z.array(
            z.object({
                label: z.string(),
                url: z.string(),
            })
        ).default([]),
    }).default({}),

    summary: z.string().default(""),

    experience: z.array(
        z.object({
            company: z.string().default(""),
            role: z.string().default(""),
            location: z.string().default(""),
            period: z.string().default(""),
            bullets: z.array(z.string()).default([]),
        })
    ).default([]),

    education: z.array(
        z.object({
            degree: z.string().default(""),
            school: z.string().default(""),
            location: z.string().default(""),
            period: z.string().default(""),
            details: z.string().default(""),
        })
    ).default([]),

    skills: z.array(z.string()).default([]),

    projects: z.array(
        z.object({
            name: z.string().default(""),
            description: z.string().default(""),
            tech: z.array(z.string()).default([]),
            links: z.array(
                z.object({
                    label: z.string(),
                    url: z.string(),
                })
            ).default([]),
        })
    ).default([]),

    certifications: z.array(
        z.object({
            name: z.string().default(""),
            issuer: z.string().default(""),
            year: z.string().default(""),
        })
    ).default([]),

    languages: z.array(z.string()).default([]),
    interests: z.array(z.string()).default([]),
});

const EMPTY = {
    basics: {
        name: "",
        title: "",
        location: "",
        email: "",
        phone: "",
        links: [],
    },
    summary: "",
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    interests: [],
};

function buildPrompt(rawText) {
    return `
Extract all available information from this resume.
Return valid structured JSON matching the provided schema.
Do not invent missing information. Use empty strings or arrays
for information that is not present.

RESUME TEXT:
${rawText}
`;
}

// IMPORTANT: This name must match the resumes.js route.
async function parseStructured(rawText) {
    if (!rawText || !rawText.trim()) {
        return EMPTY;
    }

    if (!ai) {
        throw new Error("Gemini API key is missing in backend .env");
    }

    const prompt = buildPrompt(rawText);

    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const result = await ai.models.generateContent({
                model: env.geminiModel,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: resumeSchema,
                     // temperature: 0.1,
                },
            });

            const responseText =
                typeof result.text === "function"
                    ? result.text()
                    : result.text;

            if (!responseText) {
                throw new Error("Gemini returned an empty response");
            }

            const parsed = JSON.parse(responseText);

            return validator.parse(parsed);
        } catch (err) {
            console.error(
                `Resume parsing attempt ${attempt} failed:`,
                err.message
            );

            if (attempt === 2) {
                throw err;
            }
        }
    }

    return EMPTY;
}

module.exports = { parseStructured };
