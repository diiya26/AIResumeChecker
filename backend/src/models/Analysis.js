
const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        severity: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium"
        },
        explanation: String,
        fix: String,
    },
    { _id: false }
);

const strengthSchema = new mongoose.Schema(
    {
        title: { type: String, required: true },
        evidence: String
    },
    { _id: false }
);

const bulletRewriteSchema = new mongoose.Schema(
    {
        original: { type: String, required: true },
        improved: { type: String, required: true },
        reason: { type: String, required: true }
    },
    { _id: false }
);

const scoreBreakdownSchema = new mongoose.Schema(
    {
        keywords: { type: Number, min: 0, max: 25 },
        formatting: { type: Number, min: 0, max: 25 },
        impact: { type: Number, min: 0, max: 25 },
        clarity: { type: Number, min: 0, max: 25 },
    },
    { _id: false }
);

const analysisSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        resumeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Resume",
            required: true,
            index: true,
        },

        versionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ResumeVersion",
            required: true,
            index: true,
        },

        atsScore: {
            type: Number,
            min: 0,
            max: 100,
            required: true
        },

        scoreBreakdown: {
            type: scoreBreakdownSchema,
            required: true
        },

        issues: {
            type: [issueSchema],
            default: []
        },

        strengths: {
            type: [strengthSchema],
            default: []
        },

        bulletRewrites: {
            type: [bulletRewriteSchema],
            default: []
        },

        keywordsPresent: {
            type: [String],
            default: []
        },

        keywordsMissing: {
            type: [String],
            default: []
        },

        summary: {
            type: String,
            default: ""
        },

        promptTokens: Number,
        responseTokens: Number,
    },
    { timestamps: true }
);

module.exports = mongoose.model("Analysis", analysisSchema);
