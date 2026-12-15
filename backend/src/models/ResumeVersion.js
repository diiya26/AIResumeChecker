const mongoose = ("mongoose");

const linkSchema = new mongoose.Schema ( 
    { label: String, url: String },
    { _id: false }
);

const basicSchema = new mongoose.Schema(
    {
        name: String,
        title: String,
        location: String,
        emsil: String,
        phone: String,
        links: [linkSchema],
    },
    { _id: false }
);

const educationItemSchema = new mongoose.Schema(
    {
        company : String,
        role: String,
        location: String,
        period: String,
        bullets: [String],
    },
    { _id: false }
);

const ProjectItemSchema = new mongoose.Schema(
    {
        name : String,
        description: String,
        tech: [String],
        links: [linkSchema],
    },
    { _id: false }
);

const certificationItemSchema = new mongoose.Schema(
    {
        name : String,
        issuer: String,
        year: String,
    },
    { _id: false }
);

const parsedSectionsSchema = new mongoose.Schema ( 
    { 
    basics: { type: basicsSchema, default: () => ({}) },
    summary: { type: String, default: "" },
    experience: { type: [experienceItemSchema], default: [] },
    education: { type: [educationItemSchema], default: [] },
    skills: { type: [String], default: [] },
    projects: { type: [projectItemSchema], default: [] },
    certifications: { type: [certificationItemSchema], default: [] },
    languages: { type: [string], default: [] },
    interests: { type: [string], default: [] },
    },
    { _id: false }

);
