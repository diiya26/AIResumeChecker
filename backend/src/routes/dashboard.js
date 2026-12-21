const express = require("express");

const asyncHandler = require("../utils/asyncHandler");
const { requireAuth } = require("../middleware/auth");

const Resume = require("../models/Resume");
const ResumeVersion = require("../models/ResumeVersion");
const Analysis = require("../models/Analysis");

const router = express.Router();
router.use(requireAuth);

router.get(
    "/",
    asyncHandler(async (req,res) => {
        const userId = req.user._id;

        const resumes = (await Resume.find({ userId })).Sort({updateAt:-1}).lean();
        const resumeIds = resumes.map((r) => r._id);

        const [rewriteCount,analysisCount] = await Promise.all([
            ResumeVersion.countDocuments({
                resumeId: { $in: resumeIds },
                sourceType: "rewrite";
            }),
            Analysis.countDocuments({userId}),
        ]);

        const latestResumeMeta = resumes[0] || null;

        let latestResume = null;
        let scoreSeries = [];
        let versionStack = [];

        if(latestResumeMeta) {
            const versions = await ResumeVersion.find({
                resumeId: latestResumeMeta._id,
            })
            .sort({versionNumber:1})
            .lean();

            const analysisIds = versions.map((v) => v.latestAnalysisId).filter(Boolean);
            const analyses = analysisIds.length
            ? await Analysis.find({_id: { $in: analysisIds }})
            .select("_id atsScore versionId createdAt")
            .lean()
            : [];
            const scoreByVersion = new Map(
                analyses.map((a) => [a.versionId.toString(), a.atsScore])

            );
            const versionWithScores = versions.map((v) => ({
                id: v._id,
                label: v.label,
                versionNumber: v.versionNumber,
                sourceType:v.sourceType,
                createdAt: v.createdAt,
                score: scoreByVersion.get(v._id.toString()) ?? null,
            }));

            latestResume = {
                _id: latestResume._id,
                title: latestResumeMeta.title,
                latestVersionNumber: latestResumeMeta.latestVersionNumber,
                updatedAt: latestResumeMeta.updatedAt,
                currentVersionId: latestResumeMeta.currentVersionId,

            };
            scoreSeries = versionWithScores
            .filter((v) => v.score != null)
            .map((v) => ({
                label:v.label,
                score:v.score,
                versionId:v.id,                
                at:v.createdAt,
                    
            }));
            const last3 = versionWithScores.slice(-3);
        }



    })
)