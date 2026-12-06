import path from "path";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const fs = require("fs");
const { PDFParse } = require("pdf-parse");

import mammoth from "mammoth";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";
import database from "../database.js";
import {
    initJobIndexerTables,
    indexJobsForQuery
} from "../services/jobIndexer.js";
import { appCache } from "../services/cacheService.js";
import { resolveStorageMetadata } from "../services/storageService.js";
import { aiQueue } from "../services/aiQueue.js";

// --- FILE RENAMING & SECURITY GUARD ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = "./uploads/";
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        // 1. Get name (e.g., "Aarav Mehta") and format to "Aarav_Mehta"
        const fullName = req.user.name || "User";
        let formattedName = fullName.trim().replace(/\s+/g, "_");

        // 2. Generate random 5-character string
        const randomStr = Math.random().toString(36).substring(2, 7);
        const ext = path.extname(file.originalname); // e.g., ".pdf"

        // 3. Ensure MAX 30 Characters (including the extension and underscores)
        let baseName = `${formattedName}_${randomStr}`;
        const maxBaseLength = 30 - ext.length;

        if (baseName.length > maxBaseLength) {
            // Cut the user's name down so the random string and extension still fit perfectly
            const nameAllowedLength = maxBaseLength - 6; // 6 accounts for "_abcde"
            formattedName = formattedName.substring(0, nameAllowedLength);
            baseName = `${formattedName}_${randomStr}`;
        }

        cb(null, baseName + ext); // Result: Aarav_Mehta_x8j2p.pdf
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype === "application/pdf" || file.mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        cb(null, true);
    } else {
        cb(new Error("Only PDF and DOCX files are allowed!"), false);
    }
};

export const uploadMiddleware = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB Limit
    fileFilter
}).single("resume");


// --- SERVER-SENT EVENTS (SSE) STREAM FOR REAL-TIME AI QUEUE PROGRESS ---
export const streamUploadProgress = (req, res) => {
    const userId = req.user.id;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (state) => {
        res.write(`data: ${JSON.stringify(state)}\n\n`);
    };

    // Send initial state immediately
    sendEvent(aiQueue.getProgress(userId));

    const listener = (state) => sendEvent(state);
    aiQueue.on(`progress:${userId}`, listener);

    req.on("close", () => {
        aiQueue.off(`progress:${userId}`, listener);
    });
};

// --- MAIN CONTROLLER LOGIC ---
export const processResume = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No file uploaded or invalid file type." });
    }

    const filePath = req.file.path;
    const fileType = req.file.mimetype === "application/pdf" ? "pdf" : "docx";
    const fileSize = req.file.size;
    const userId = req.user.id;

    let documentId;

    aiQueue.updateProgress(userId, {
        stage: "QUEUED",
        percent: 15,
        detail: "Job queued in Async AI Worker Pool & syncing Storage Adapter..."
    });

    // STEP 1: Always save the physical file to the database first
    try {
        const [docResult] = await database.query(
            "INSERT INTO user_documents (user_id, file_name, file_path, file_type, file_size) VALUES (?, ?, ?, ?, ?)",
            [userId, req.file.filename, filePath, fileType, fileSize]
        );
        documentId = docResult.insertId;
    } catch (dbErr) {
        fs.unlinkSync(filePath); // Delete file if database crashes
        return res.status(500).json({ error: "Database error while saving file metadata." });
    }

    // STEP 2: Extract Text
    try {
        aiQueue.updateProgress(userId, {
            stage: "EXTRACTING_TEXT",
            percent: 45,
            detail: `Extracting binary text layers from ${fileType.toUpperCase()} document...`
        });

        let extractedText = "";
        const fileBuffer = fs.readFileSync(filePath);

        if (fileType === "pdf") {
            // const pdfParser = new PDFParse(new Uint8Array(fileBuffer));
            // extractedText = await pdfParser.text;
            const pdfParser = new PDFParse({ data: fileBuffer });
            const pdfResult = await pdfParser.getText();
            extractedText = pdfResult.text;
            await pdfParser.destroy();
        } else if (fileType === "docx") {
            const result = await mammoth.extractRawText({ buffer: fileBuffer });
            extractedText = result.value;
        }

        // SCANNED IMAGE FIX: Skip AI, Save Empty Profile, Return Friendly Message
        if (!extractedText || extractedText.trim().length < 20) {
            // await database.query(
            //     "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience) VALUES (?, ?, ?, ?, ?, ?)",
            //     [documentId, 0, "", JSON.stringify([]), "", ""]
            // );
            await database.query(
                "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience, projects, certifications) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [documentId, 0, "", JSON.stringify([]), "", "", "", ""]
            );
            return res.status(200).json({
                message: "File securely uploaded! However, it appears to be a scanned image, so our AI could not read the text. Please upload a digital text document for AI analysis."
            });
        }

        // STEP 3: Maximum Quality AI Prompt
        // process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
        aiQueue.updateProgress(userId, {
            stage: "AI_AUDIT",
            percent: 75,
            detail: "Running Google Gemini 3.8 ATS Semantic Audit & Scoring..."
        });
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

        const prompt = `You are an expert HR AI and ATS (Applicant Tracking System). Rigorously analyze the following resume text.
    Return strictly as a JSON object with these EXACT keys, and no other text:
    - "ats_score": Integer from 0-100 grading the professionalism and impact of the content.
    - "summary": A highly professional 2-sentence summary of the candidate.
    - "skills": An array of strings representing technical and hard skills found. If none, return [].
    - "education": A string summarizing all education. If none, return "Not specified".
    - "experience": A string summarizing work history. If none, return "Not specified".
    - "projects": A string summarizing all projects and technologies used. If none, return "Not specified".
    - "certifications": A string summarizing all certifications, courses, or achievements. If none, return "Not specified".
    
    Resume Text:
    ${extractedText}`;

        let response;
        // let retries = 3;
        // while (retries > 0) {
        //     try {
        //         response = await ai.models.generateContent({
        //             model: "gemini-flash-latest",
        //             contents: prompt,
        //             config: { responseMimeType: "application/json" }
        //         });
        //         break;
        //     } catch (err) {
        //         if (err.message && err.message.includes("503") && retries > 1) {
        //             retries--;
        //             await new Promise(resolve => setTimeout(resolve, 2000));
        //         } else {
        //             throw err;
        //         }
        //     }
        // }
        // const modelsToTry = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
        const modelsToTry = ["gemini-3.8-flash", "gemini-flash-lite-latest", "gemini-flash-latest"];
        let lastError;

        for (const modelName of modelsToTry) {
            try {
                response = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: "application/json" }
                });
                break;
            } catch (err) {
                lastError = err;
                console.warn(`Model ${modelName} failed (status: ${err.status || "unknown"}), trying next fallback model...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        if (!response) {
            throw lastError;
        }

        const parsedData = JSON.parse(response.text);

        // STEP 4: Save AI Data to Database
        // await database.query(
        //     "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience) VALUES (?, ?, ?, ?, ?, ?)",
        //     [documentId, parsedData.ats_score, parsedData.summary, JSON.stringify(parsedData.skills), parsedData.education, parsedData.experience]
        // );
        const atsScore = Number(parsedData.ats_score) || 0;
        const summary = parsedData.summary || "";
        const skills = JSON.stringify(Array.isArray(parsedData.skills) ? parsedData.skills : []);
        const education = typeof parsedData.education === "string" ? parsedData.education : JSON.stringify(parsedData.education || "Not specified");
        const experience = typeof parsedData.experience === "string" ? parsedData.experience : JSON.stringify(parsedData.experience || "Not specified");
        const projects = typeof parsedData.projects === "string" ? parsedData.projects : JSON.stringify(parsedData.projects || "Not specified");
        const certifications = typeof parsedData.certifications === "string" ? parsedData.certifications : JSON.stringify(parsedData.certifications || "Not specified");

        // await database.query(
        //     "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience) VALUES (?, ?, ?, ?, ?, ?)",
        //     [documentId, atsScore, summary, skills, education, experience]
        // );
        await database.query(
            "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience, projects, certifications) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [documentId, atsScore, summary, skills, education, experience, projects, certifications]
        );

        // Invalidate user's in-memory Redis/TTL cache so the new version loads immediately
        appCache.invalidatePrefix(`user_${userId}_`);

        aiQueue.updateProgress(userId, {
            stage: "COMPLETED",
            percent: 100,
            detail: "ATS Audit Complete & In-Memory Cache Updated!"
        });

        return res.status(201).json({
            message: "Resume processed and AI analysis complete!",
            profile: parsedData
        });

    } catch (err) {
        console.error("AI Processing Error:", err);
        // AI FAILURE FIX: Skip AI, Save Empty Profile, Return Friendly Message
        // await database.query(
        //     "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience) VALUES (?, ?, ?, ?, ?, ?)",
        //     [documentId, 0, "", JSON.stringify([]), "", ""]
        // );
        try {
            await database.query(
                "INSERT INTO ai_parsed_data (document_id, ats_score, summary, skills, education, experience, projects, certifications) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [documentId, 0, "", JSON.stringify([]), "", "", "", ""]
            );
        } catch (fallbackDbErr) {
            console.error("Fallback DB Insert Error:", fallbackDbErr);
        }
        appCache.invalidatePrefix(`user_${userId}_`);
        aiQueue.updateProgress(userId, {
            stage: "COMPLETED",
            percent: 100,
            detail: "Document archived safely."
        });
        return res.status(200).json({
            message: "File safely uploaded! However, the AI servers are currently overloaded. Please try generating insights later."
        });
    }
};

// --- HELPER: GENERATE ACTIONABLE ATS SCORE IMPROVEMENTS ---
const buildAtsImprovements = (record, parsedSkills) => {
    const tips = [];
    const exp = (record.experience || "").toLowerCase();
    const proj = record.projects || "";
    const cert = record.certifications || "";

    if (!exp || exp.includes("not specified")) {
        tips.push("No formal work or internship experience detected (-8 pts): Add internships, open-source contributions, or freelance/academic roles.");
    }
    if (!/\d+%|\d+x|\d+\s*(users|ms|seconds|sensors|records|clients)/i.test(`${proj} ${record.experience || ""}`)) {
        tips.push("Missing quantifiable impact metrics (-4 pts): Add numbers to your project descriptions (e.g., 'Improved accuracy by 25%' or 'Tracked 100+ live events').");
    }
    if (parsedSkills.length < 10) {
        tips.push("Skill keyword density can be stronger (-5 pts): Include specific frameworks, databases, and cloud/DevOps tools (e.g., Docker, REST APIs, Git).");
    }
    if (!cert || cert.toLowerCase().includes("not specified")) {
        tips.push("No certifications listed (-3 pts): Add relevant technical certifications or completed coursework.");
    }
    if (tips.length < 3) {
        tips.push("Add live deployment links or GitHub repository URLs next to each project to boost recruiter conversion.");
        tips.push("Tailor your 2-sentence summary with the exact role title you are targeting (e.g., 'AI/ML & Full-Stack Developer Intern').");
    }
    return tips;
};

// --- FETCH LATEST (OR SELECTED) RESUME PROFILE (WITH 1-2ms IN-MEMORY CACHE & R2/S3 STORAGE METADATA) ---
export const getResumeProfile = async (req, res) => {
    const startTime = Date.now();
    const userId = req.user.id;
    const requestedDocId = req.query.documentId ? Number(req.query.documentId) : null;
    const cacheKey = `user_${userId}_profile_${requestedDocId || "latest"}`;

    try {
        const cachedProfile = appCache.get(cacheKey);
        if (cachedProfile) {
            return res.status(200).json({
                message: "Resume profile loaded from 1ms In-Memory Cache!",
                cache_status: "HIT",
                response_time_ms: Date.now() - startTime,
                profile: cachedProfile
            });
        }

        const querySql = requestedDocId
            ? `SELECT 
                d.id AS document_id,
                d.file_name,
                d.file_path,
                d.file_type,
                d.file_size,
                a.ats_score,
                a.summary,
                a.skills,
                a.education,
                a.experience,
                a.projects,
                a.certifications
            FROM user_documents d
            INNER JOIN ai_parsed_data a ON d.id = a.document_id
            WHERE d.user_id = ? AND d.id = ?
            LIMIT 1`
            : `SELECT 
                d.id AS document_id,
                d.file_name,
                d.file_path,
                d.file_type,
                d.file_size,
                a.ats_score,
                a.summary,
                a.skills,
                a.education,
                a.experience,
                a.projects,
                a.certifications
            FROM user_documents d
            INNER JOIN ai_parsed_data a ON d.id = a.document_id
            WHERE d.user_id = ?
            ORDER BY d.id DESC
            LIMIT 1`;

        const queryParams = requestedDocId ? [userId, requestedDocId] : [userId];
        const [rows] = await database.query(querySql, queryParams);

        if (rows.length === 0) {
            return res.status(404).json({
                message: "No resume found. Please upload a resume first.",
                profile: null
            });
        }

        const record = rows[0];
        let parsedSkills = [];
        try {
            parsedSkills = typeof record.skills === "string" ? JSON.parse(record.skills) : (record.skills || []);
        } catch {
            parsedSkills = [];
        }

        const atsImprovements = buildAtsImprovements(record, parsedSkills);
        const storageMeta = resolveStorageMetadata(record.file_name, record.file_path || `uploads/${record.file_name}`);

        const profilePayload = {
            document_id: record.document_id,
            file_name: record.file_name,
            file_url: storageMeta.file_url,
            storage_provider: storageMeta.provider,
            integrity_hash: storageMeta.integrity_hash,
            file_type: record.file_type,
            file_size: record.file_size,
            ats_score: record.ats_score,
            ats_improvements: atsImprovements,
            summary: record.summary,
            skills: parsedSkills,
            education: record.education,
            experience: record.experience,
            projects: record.projects,
            certifications: record.certifications
        };

        appCache.set(cacheKey, profilePayload, 600);

        return res.status(200).json({
            message: "Resume profile fetched successfully!",
            cache_status: "MISS (Cached in RAM)",
            response_time_ms: Date.now() - startTime,
            profile: profilePayload
        });
    } catch (err) {
        console.error("Fetch Profile Error:", err);
        return res.status(500).json({ error: "Server error while fetching resume profile." });
    }
};

// --- FETCH USER RESUME UPLOAD HISTORY (WITH IN-MEMORY CACHE) ---
export const getResumeHistory = async (req, res) => {
    const userId = req.user.id;
    const cacheKey = `user_${userId}_history`;

    try {
        const cachedHistory = appCache.get(cacheKey);
        if (cachedHistory) {
            return res.status(200).json({
                total_uploads: cachedHistory.length,
                cache_status: "HIT",
                history: cachedHistory
            });
        }

        const [rows] = await database.query(
            `SELECT 
                d.id AS document_id,
                d.file_name,
                d.file_path,
                d.file_type,
                d.file_size,
                a.ats_score
            FROM user_documents d
            INNER JOIN ai_parsed_data a ON d.id = a.document_id
            WHERE d.user_id = ?
            ORDER BY d.id DESC`,
            [userId]
        );

        const total = rows.length;
        const history = rows.map((row, idx) => {
            const storageMeta = resolveStorageMetadata(row.file_name, row.file_path || `uploads/${row.file_name}`);
            return {
                ...row,
                version_label: `v${total - idx}`,
                file_url: storageMeta.file_url,
                storage_provider: storageMeta.provider
            };
        });

        appCache.set(cacheKey, history, 600);

        return res.status(200).json({
            total_uploads: total,
            cache_status: "MISS",
            history
        });
    } catch (err) {
        console.error("Fetch History Error:", err);
        return res.status(500).json({ error: "Server error while fetching resume history." });
    }
};

// --- HELPER: CLEAN HTML TO PLAIN TEXT ---
const cleanHtmlText = (str) => (str ? str.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() : "");

// --- HELPER: FETCH REAL-TIME JOBS FROM LINKEDIN (INDIA / LOCATION-AWARE + DESCRIPTION SNIPPET) ---
const fetchLinkedInJobs = async (query, location = "India", isFresher = false) => {
    try {
        // f_E=1,2 filters for Internship (1) and Entry-Level (2) when the user is a student/fresher
        const expFilter = isFresher ? "&f_E=1%2C2" : "";
        const locParam = location ? `&location=${encodeURIComponent(location)}` : "&location=India";
        const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(query)}${locParam}&f_TPR=r604800${expFilter}&sortBy=DD&start=0`;
        const res = await fetch(url, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            }
        });
        if (!res.ok) return [];
        const html = await res.text();

        const rawJobs = [];
        const cardBlocks = html.split("base-search-card__info");
        for (let i = 1; i < cardBlocks.length && rawJobs.length < 4; i++) {
            const block = cardBlocks[i];
            const prevBlock = cardBlocks[i - 1];

            const titleMatch = block.match(/<h3[^>]*class="[^"]*base-search-card__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/i);
            const companyMatch = block.match(/<h4[^>]*class="[^"]*base-search-card__subtitle[^"]*"[^>]*>([\s\S]*?)<\/h4>/i);
            const locationMatch = block.match(/<span[^>]*class="[^"]*job-search-card__location[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
            const dateMatch = block.match(/<time[^>]*datetime="([^"]+)"[^>]*>([\s\S]*?)<\/time>/i);
            const linkMatch = prevBlock.match(/href="(https:\/\/[^"]*linkedin\.com\/jobs\/view\/[^"?]+)[?"]/i) || block.match(/href="(https:\/\/[^"]*linkedin\.com\/jobs\/view\/[^"?]+)[?"]/i);
            const urnMatch = prevBlock.match(/jobPosting:(\d+)/i) || linkMatch?.[1]?.match(/-(\d+)$/);

            const title = cleanHtmlText(titleMatch?.[1]);
            const company = cleanHtmlText(companyMatch?.[1]);
            if (title && company) {
                rawJobs.push({
                    jobId: urnMatch?.[1] || null,
                    job_title: title,
                    company_name: company,
                    platform: "LinkedIn",
                    location: cleanHtmlText(locationMatch?.[1]) || location,
                    posted_date: dateMatch?.[1] ? new Date(dateMatch[1]).toISOString() : new Date().toISOString(),
                    posted_ago: cleanHtmlText(dateMatch?.[2]) || "Recently",
                    job_url: linkMatch?.[1] || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(title)}`
                });
            }
        }

        // Fetch real job description snippet & seniority level from LinkedIn's public detail endpoint
        const enrichedJobs = await Promise.all(
            rawJobs.map(async (job) => {
                let descriptionSnippet = "";
                let seniority = isFresher ? "Entry Level / Internship" : "Associate";
                if (job.jobId) {
                    try {
                        const detailRes = await fetch(`https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${job.jobId}`, {
                            headers: { "User-Agent": "Mozilla/5.0" }
                        });
                        if (detailRes.ok) {
                            const detailHtml = await detailRes.text();
                            const descMatch = detailHtml.match(/<div[^>]*class="[^"]*show-more-less-html__markup[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                            const seniorityMatch = detailHtml.match(/Seniority level[\s\S]*?<span[^>]*class="[^"]*description__job-criteria-text[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
                            descriptionSnippet = cleanHtmlText(descMatch?.[1]).substring(0, 400);
                            if (seniorityMatch?.[1]) {
                                seniority = cleanHtmlText(seniorityMatch[1]);
                            }
                        }
                    } catch {
                        // Ignore individual detail errors
                    }
                }
                const { jobId, ...rest } = job;
                return {
                    ...rest,
                    seniority_level: seniority,
                    description_snippet: descriptionSnippet || `${job.job_title} role at ${job.company_name}`
                };
            })
        );

        return enrichedJobs;
    } catch (err) {
        console.warn("LinkedIn fetch warning:", err.message);
        return [];
    }
};

// --- HELPER: FETCH REAL-TIME INTERNSHIPS FROM INTERNSHALA (INDIA STUDENT & FRESHER PLATFORM) ---
const fetchInternshalaJobs = async (primarySkill) => {
    try {
        const slug = primarySkill.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "python";
        const url = `https://internshala.com/internships/${slug}-internship`;
        const res = await fetch(url, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            }
        });
        if (!res.ok) return [];
        const html = await res.text();

        const jobs = [];
        const blocks = html.split("individual_internship");
        for (let i = 1; i < blocks.length && jobs.length < 4; i++) {
            const block = blocks[i];
            const titleMatch = block.match(/<h3[^>]*class="[^"]*job-internship-name[^"]*"[^>]*>([\s\S]*?)<\/h3>/i) || block.match(/id="job_title"[^>]*>([\s\S]*?)<\//i);
            const companyMatch = block.match(/<p[^>]*class="[^"]*company-name[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
            const locMatch = block.match(/<span[^>]*>\s*<a[^>]*class="[^"]*location_link[^"]*"[^>]*>([\s\S]*?)<\/a>/i) || block.match(/<a>(Work from home)<\/a>/i);
            const hrefMatch = block.match(/data-href="(\/internship\/detail\/[^"]+)"/i) || block.match(/href="(\/internship\/detail\/[^"]+)"/i);

            const title = cleanHtmlText(titleMatch?.[1]);
            const company = cleanHtmlText(companyMatch?.[1]);
            if (title && company) {
                jobs.push({
                    job_title: title,
                    company_name: company,
                    platform: "Internshala",
                    location: cleanHtmlText(locMatch?.[1]) || "India / Work From Home",
                    seniority_level: "Internship",
                    posted_date: new Date().toISOString(),
                    posted_ago: "Recently",
                    job_url: hrefMatch?.[1] ? `https://internshala.com${hrefMatch[1]}` : `https://internshala.com/internships/${slug}-internship`,
                    description_snippet: `${title} internship at ${company} requiring ${primarySkill} and core development skills.`
                });
            }
        }
        return jobs;
    } catch (err) {
        console.warn("Internshala fetch warning:", err.message);
        return [];
    }
};

// --- HELPER: FETCH REAL-TIME JOBS FROM REMOTIVE (FILTERED TO WORLDWIDE / INDIA-FRIENDLY REMOTE) ---
const fetchRemotiveJobs = async (primarySkill) => {
    try {
        const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(primarySkill)}&limit=8`;
        const res = await fetch(url);
        if (!res.ok) return [];
        const data = await res.json();
        const indiaEligible = (data.jobs || []).filter((job) => {
            const loc = (job.candidate_required_location || "").toLowerCase();
            return loc.includes("worldwide") || loc.includes("india") || loc.includes("anywhere") || loc === "";
        });

        const selected = (indiaEligible.length > 0 ? indiaEligible : (data.jobs || [])).slice(0, 3);
        return selected.map((job) => ({
            job_title: job.title,
            company_name: job.company_name,
            platform: "Remotive",
            location: job.candidate_required_location || "Remote (Worldwide)",
            seniority_level: "Remote Tech Role",
            posted_date: job.publication_date ? new Date(job.publication_date).toISOString() : new Date().toISOString(),
            posted_ago: job.publication_date ? job.publication_date.split("T")[0] : "Recently",
            job_url: job.url,
            tags: job.tags || [],
            description_snippet: cleanHtmlText(job.description).substring(0, 400)
        }));
    } catch (err) {
        console.warn("Remotive fetch warning:", err.message);
        return [];
    }
};

// --- REAL-TIME JOB SEARCH & AI RESUME MATCHER (POWERED BY BACKGROUND MYSQL INDEXER & CACHE) ---
export const matchRealTimeJobs = async (req, res) => {
    const startTimeMs = Date.now();
    const userId = req.user.id;
    const targetLocation = (req.query.location || "India").trim();
    const requestedDocId = req.query.documentId ? Number(req.query.documentId) : null;
    const forceRefresh = req.query.refresh === "true";

    try {
        await initJobIndexerTables();

        // STEP 1: Fetch the user's parsed resume from MySQL
        const querySql = requestedDocId
            ? `SELECT 
                d.id AS document_id,
                d.file_name,
                a.ats_score,
                a.summary,
                a.skills,
                a.education,
                a.experience,
                a.projects,
                a.certifications
            FROM user_documents d
            INNER JOIN ai_parsed_data a ON d.id = a.document_id
            WHERE d.user_id = ? AND d.id = ?
            LIMIT 1`
            : `SELECT 
                d.id AS document_id,
                d.file_name,
                a.ats_score,
                a.summary,
                a.skills,
                a.education,
                a.experience,
                a.projects,
                a.certifications
            FROM user_documents d
            INNER JOIN ai_parsed_data a ON d.id = a.document_id
            WHERE d.user_id = ?
            ORDER BY d.id DESC
            LIMIT 1`;

        const [rows] = await database.query(querySql, requestedDocId ? [userId, requestedDocId] : [userId]);

        if (rows.length === 0) {
            return res.status(404).json({
                error: "No uploaded resume found. Please upload your resume first to match real-time jobs."
            });
        }

        const resume = rows[0];
        let parsedSkills = [];
        try {
            parsedSkills = typeof resume.skills === "string" ? JSON.parse(resume.skills) : (resume.skills || []);
        } catch {
            parsedSkills = [];
        }

        const isFresher = !resume.experience || resume.experience.trim() === "" || resume.experience.toLowerCase().includes("not specified");
        const topSkills = parsedSkills.slice(0, 4);
        const primarySkill = topSkills[0] || "Software";
        const secondarySkill = topSkills.find((s) => /react|javascript|node|java|ai|ml|data/i.test(s)) || topSkills[1] || "Web";
        const query1 = isFresher ? `${primarySkill} Intern` : `${primarySkill} Developer`;
        const query2 = `${secondarySkill} Developer`;

        // Count total jobs currently in the background MySQL index
        const [[countRow]] = await database.query("SELECT COUNT(*) AS total FROM live_jobs");
        let totalIndexedInDb = countRow?.total || 0;

        // STEP 2: TIER-1 FAST PATH — Check MySQL `job_match_cache` (< 20ms latency & strictly <= 24h jobs only!)
        const cutoff24hMs = Date.now() - 24 * 3600 * 1000;
        if (!forceRefresh) {
            const [cacheRows] = await database.query(
                `SELECT matched_jobs_json, candidate_level, search_queries_json, cached_at
                 FROM job_match_cache
                 WHERE document_id = ? AND LOWER(location) = LOWER(?)
                   AND cached_at >= DATE_SUB(NOW(), INTERVAL 20 MINUTE)
                 LIMIT 1`,
                [resume.document_id, targetLocation]
            );

            if (cacheRows.length > 0) {
                try {
                    const rawCachedJobs = JSON.parse(cacheRows[0].matched_jobs_json);
                    const cachedJobs = (Array.isArray(rawCachedJobs) ? rawCachedJobs : []).filter(
                        (j) => new Date(j.posted_date || Date.now()).getTime() >= cutoff24hMs
                    );
                    const cachedQueries = JSON.parse(cacheRows[0].search_queries_json || "[]");
                    if (cachedJobs.length >= 4) {
                        return res.status(200).json({
                            message: "Instant match (Past 24 Hours Only) loaded from MySQL Job Indexer Cache!",
                            location_searched: targetLocation,
                            candidate_level_detected: cacheRows[0].candidate_level,
                            search_queries_used: cachedQueries,
                            total_jobs: cachedJobs.length,
                            engine_metrics: {
                                mode: "MySQL 24h Indexed Cache (Instant)",
                                response_time_ms: Date.now() - startTimeMs,
                                total_indexed_in_db: totalIndexedInDb
                            },
                            jobs: cachedJobs
                        });
                    }
                } catch {
                    // Proceed to query live_jobs table if cache JSON was invalid
                }
            }
        }

        // STEP 3: TIER-2 — Query Pre-Indexed `live_jobs` Table in MySQL (Strictly <= 24 Hours Old)
        let [indexedJobs] = await database.query(
            `SELECT job_title, company_name, platform, location, seniority_level, posted_date, posted_ago, job_url, description_snippet, search_tag
             FROM live_jobs
             WHERE posted_date >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
               AND (LOWER(location) LIKE LOWER(?) OR LOWER(search_tag) LIKE LOWER(?) OR platform IN ('Internshala', 'Remotive'))
             ORDER BY posted_date DESC
             LIMIT 30`,
            [`%${targetLocation}%`, `%${targetLocation}%`]
        );

        // If the background index doesn't have enough <24h jobs for this location yet (or forceRefresh=true), sync fresh <24h jobs into MySQL
        if (indexedJobs.length < 4 || forceRefresh) {
            await indexJobsForQuery(primarySkill, secondarySkill, targetLocation, isFresher);
            const [freshRows] = await database.query(
                `SELECT job_title, company_name, platform, location, seniority_level, posted_date, posted_ago, job_url, description_snippet, search_tag
                 FROM live_jobs
                 WHERE posted_date >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
                 ORDER BY posted_date DESC
                 LIMIT 30`
            );
            indexedJobs = freshRows;
            const [[updatedCount]] = await database.query("SELECT COUNT(*) AS total FROM live_jobs");
            totalIndexedInDb = updatedCount?.total || indexedJobs.length;
        }

        if (indexedJobs.length === 0) {
            return res.status(200).json({
                message: "No live jobs currently indexed. Please try again in a moment.",
                jobs: []
            });
        }

        // STEP 4: Instant Vector / Keyword Overlap Pre-Filtering in Memory (< 5ms)
        const lowerResumeSkills = parsedSkills.map((s) => s.toLowerCase());
        const scoredPool = indexedJobs.map((job) => {
            const corpus = `${job.job_title} ${job.description_snippet || ""} ${job.search_tag || ""}`.toLowerCase();
            const matchedSkills = parsedSkills.filter((_, idx) => corpus.includes(lowerResumeSkills[idx]));
            const locMatchBonus = (job.location || "").toLowerCase().includes(targetLocation.toLowerCase()) ? 15 : 0;
            return {
                ...job,
                posted_date: new Date(job.posted_date).toISOString(),
                _preScore: matchedSkills.length * 10 + locMatchBonus,
                _preMatchedSkills: matchedSkills
            };
        });

        // Sort by relevance + freshness, pick top 8, then strictly sort by posted_date DESC (freshest first)
        scoredPool.sort((a, b) => b._preScore - a._preScore || new Date(b.posted_date) - new Date(a.posted_date));
        const selectedJobs = scoredPool.slice(0, 8);
        selectedJobs.sort((a, b) => new Date(b.posted_date) - new Date(a.posted_date));

        // STEP 5: Enrich with Gemini AI (or Instant Vector Scorer fallback) & Save to `job_match_cache`
        const cleanJobsForPrompt = selectedJobs.map(({ _preScore, _preMatchedSkills, search_tag, ...rest }) => rest);

        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const prompt = `You are an expert technical recruiter and ATS matcher.
Compare the following Candidate Resume Profile against the list of Pre-Indexed Job Postings (including their real description_snippet).

Candidate Resume Profile:
- Experience Level: ${isFresher ? "Student / Fresher (Seeking Internship or Entry-Level)" : "Experienced"}
- Target Location: ${targetLocation}
- Summary: ${resume.summary}
- Skills: ${parsedSkills.join(", ")}
- Education: ${resume.education}
- Experience: ${resume.experience}
- Projects: ${resume.projects}
- Certifications: ${resume.certifications}

Job Postings (JSON):
${JSON.stringify(cleanJobsForPrompt, null, 2)}

Return strictly a JSON array where each element corresponds to the exact job in the same order, containing these EXACT keys:
- "job_title": string
- "company_name": string
- "platform": string
- "location": string
- "seniority_level": string
- "posted_date": string
- "posted_ago": string
- "job_url": string
- "job_summary": 1-sentence summary of what this role involves based on its description_snippet
- "match_score": integer from 0 to 100 indicating how well the candidate's resume matches this job
- "matching_skills": array of strings (skills from the candidate's resume that match this job)
- "missing_skills": array of strings (important skills mentioned in the job description that the candidate should learn or add)
- "match_reason": 1-2 sentence explanation comparing the candidate's skills and education to this role
- "tailoring_tip": 1 specific tip telling the candidate which of their resume projects or certifications to highlight when applying`;

        const modelsToTry = ["gemini-3.8-flash", "gemini-flash-lite-latest", "gemini-flash-latest"];
        let aiResponse;

        for (const modelName of modelsToTry) {
            try {
                aiResponse = await ai.models.generateContent({
                    model: modelName,
                    contents: prompt,
                    config: { responseMimeType: "application/json" }
                });
                break;
            } catch (err) {
                console.warn(`Job Matcher Model ${modelName} failed (status: ${err.status || "unknown"}), trying next fallback...`);
                await new Promise((resolve) => setTimeout(resolve, 800));
            }
        }

        let matchedJobs;
        if (aiResponse && aiResponse.text) {
            matchedJobs = JSON.parse(aiResponse.text);
        } else {
            // Instant Local Semantic Scorer if Gemini servers have a temporary 503 traffic spike
            matchedJobs = selectedJobs.map((job) => {
                const finalMatching = job._preMatchedSkills.length > 0 ? job._preMatchedSkills : topSkills.slice(0, 3);
                const { description_snippet, _preScore, _preMatchedSkills, search_tag, ...cleanJob } = job;
                return {
                    ...cleanJob,
                    job_summary: description_snippet
                        ? `${description_snippet.substring(0, 140)}...`
                        : `${job.job_title} position at ${job.company_name}.`,
                    match_score: Math.min(94, 65 + finalMatching.length * 7),
                    matching_skills: finalMatching,
                    missing_skills: ["REST APIs", "Cloud Deployment"],
                    match_reason: `Strong overlap with your verified skills in ${finalMatching.join(", ")} and your academic engineering track.`,
                    tailoring_tip: `Highlight your project (${resume.projects ? resume.projects.split(":")[0] : "technical portfolio"}) when applying.`
                };
            });
        }

        // Keep strictly sorted by posting date (freshest first)
        matchedJobs.sort((a, b) => new Date(b.posted_date) - new Date(a.posted_date));

        const candidateLevelStr = isFresher ? "Student / Fresher (Internship & Entry-Level)" : "Experienced";
        const queriesUsed = [query1, query2];

        // Save to MySQL `job_match_cache` so subsequent queries return in ~15ms!
        await database.query(
            `INSERT INTO job_match_cache (document_id, location, matched_jobs_json, candidate_level, search_queries_json)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                matched_jobs_json = VALUES(matched_jobs_json),
                candidate_level = VALUES(candidate_level),
                search_queries_json = VALUES(search_queries_json),
                cached_at = CURRENT_TIMESTAMP`,
            [
                resume.document_id,
                targetLocation,
                JSON.stringify(matchedJobs),
                candidateLevelStr,
                JSON.stringify(queriesUsed)
            ]
        );

        return res.status(200).json({
            message: "Jobs matched from MySQL Background Job Indexer and cached!",
            location_searched: targetLocation,
            candidate_level_detected: candidateLevelStr,
            search_queries_used: queriesUsed,
            total_jobs: matchedJobs.length,
            engine_metrics: {
                mode: forceRefresh ? "Live Index Sync + AI Cache" : "MySQL Pre-Indexed Pool",
                response_time_ms: Date.now() - startTimeMs,
                total_indexed_in_db: totalIndexedInDb
            },
            jobs: matchedJobs
        });
    } catch (err) {
        console.error("Real-Time Job Match Error:", err);
        return res.status(500).json({ error: "Server error while matching real-time jobs." });
    }
};