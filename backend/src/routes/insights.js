const express = require("express");

const asyncHandler = require("../utils/asyncHandler");
const { requireAuth } = require("../middleware/auth");

const Resume = require("../models/Resume");
const ResumeVersion = require("../models/ResumeVersion");
const Analysis = require("../models/Analysis");

const router = express.Router();
router.use(requireAuth);

function topN(items,getKey, n=8) {
    const counts = new Map();
    const extra = new Map();
    for (const item of items) {
        const.set(key, (counts.get(key) || 0 ) + 1);
        if (!extra.has(key)) extra.set(key,item);
    }
    return Array.from(counts.entries())
        .sort((a,b) => b[1] - a[1])
        .slice(0,n)
        .map(([key, count]) => ({ key, count, sample: extra.get(key) }));
}

router.get(
    "/",
    asyncHandler(async (req,res) => {
        const userId = req.user._id;

        const resumes = await Resume.find({ userId })
        .sort ({updatedAt: -1})
        .lean();
        const resumeMap = new Map(resumes.map((r)=> [r._id.toString(), r]));
        
        const analyses = await Analysis.find({ userId })
        .sort({ updatedAt : 1 })
        .lean();

        if(!analyses.length) {
            return res.json({
                empty: true,
                totalAnalyses.reduce((s,a) => s+a.atsScore)
            })
        }

    })

)



