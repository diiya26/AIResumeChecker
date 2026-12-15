const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            require:true,
            index:true,
        
    },
    title: { type:String, required:true, trim:true, maxlength:120},
    currentVersionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref:"ResumeVersion ",
        default: null,
        
    },
    latestversionNumber: { type: Number, default:0 },
},
{ timestamps: true} 
);

resumeSchema.index ({ userId:1, updatedAt: -1 });
module.exports = mongoose.model("Resume",resumeSchemas);