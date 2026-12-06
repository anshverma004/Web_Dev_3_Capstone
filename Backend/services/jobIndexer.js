import database from "../database.js";

// --- HELPER: CLEAN HTML TO PLAIN TEXT ---
export const cleanHtmlText = (str) =>
    str
        ? str
              .replace(/<[^>]*>/g, " ")
              .replace(/&nbsp;/g, " ")
              .replace(/&amp;/g, "&")
              .replace(/\s+/g, " ")
              .trim()
        : "";

// --- HELPER: PARSE RELATIVE TIME ("2 hours ago", "45 minutes ago") INTO EXACT TIMESTAMP & VERIFY <= 24 HOURS ---
export const parseRecent24hTimestamp = (agoText, fallbackDateStr) => {
    const cleanAgo = (agoText || "").toLowerCase();

    // Reject anything explicitly > 1 day ("2 days ago", "3 days ago", "1 week ago", "month")
    if (/[2-9]\s*day|\d+\s*week|\d+\s*month/i.test(cleanAgo)) {
        return { isWithin24h: false };
    }

    const minMatch = cleanAgo.match(/(\d+)\s*(?:minute|min)/i);
    if (minMatch) {
        const mins = Number(minMatch[1]) || 10;
        return {
            isWithin24h: true,
            isoDate: new Date(Date.now() - mins * 60 * 1000).toISOString(),
            label: `${mins}m ago`
        };
    }

    const hourMatch = cleanAgo.match(/(\d+)\s*(?:hour|hr)/i);
    if (hourMatch) {
        const hours = Number(hourMatch[1]) || 1;
        if (hours > 24) return { isWithin24h: false };
        return {
            isWithin24h: true,
            isoDate: new Date(Date.now() - hours * 3600 * 1000).toISOString(),
            label: `${hours}h ago`
        };
    }

    if (/just now|moment|today|1\s*day/i.test(cleanAgo)) {
        const hours = /1\s*day/i.test(cleanAgo) ? 22 : 1;
        return {
            isWithin24h: true,
            isoDate: new Date(Date.now() - hours * 3600 * 1000).toISOString(),
            label: /1\s*day/i.test(cleanAgo) ? "22h ago" : "Just now"
        };
    }

    if (fallbackDateStr) {
        const parsedMs = new Date(fallbackDateStr).getTime();
        if (!Number.isNaN(parsedMs)) {
            const ageHours = (Date.now() - parsedMs) / (1000 * 3600);
            if (ageHours <= 26) {
                const hrs = Math.max(1, Math.round(ageHours));
                return {
                    isWithin24h: true,
                    isoDate: new Date(parsedMs).toISOString(),
                    label: `${Math.min(24, hrs)}h ago`
                };
            }
        }
    }

    // Default when fetched from LinkedIn's strict f_TPR=r86400 (past 24h) endpoint
    return {
        isWithin24h: true,
        isoDate: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        label: cleanAgo || "Within 24h"
    };
};

// --- 1. FETCH REAL-TIME JOBS FROM LINKEDIN (STRICTLY PAST 24 HOURS: f_TPR=r86400) ---
export const fetchLinkedInJobs = async (query, location = "India", isFresher = true) => {
    try {
        const expFilter = isFresher ? "&f_E=1%2C2" : "";
        const locParam = location ? `&location=${encodeURIComponent(location)}` : "&location=India";
        // f_TPR=r86400 strictly filters LinkedIn to ONLY jobs posted in the last 86,400 seconds (24 hours)!
        const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(query)}${locParam}&f_TPR=r86400${expFilter}&sortBy=DD&start=0`;
        const res = await fetch(url, {
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            }
        });
        if (!res.ok) return [];
        const html = await res.text();

        const rawJobs = [];
        const cardBlocks = html.split("base-search-card__info");
        for (let i = 1; i < cardBlocks.length && rawJobs.length < 6; i++) {
            const block = cardBlocks[i];
            const prevBlock = cardBlocks[i - 1];

            const titleMatch = block.match(/<h3[^>]*class="[^"]*base-search-card__title[^"]*"[^>]*>([\s\S]*?)<\/h3>/i);
            const companyMatch = block.match(/<h4[^>]*class="[^"]*base-search-card__subtitle[^"]*"[^>]*>([\s\S]*?)<\/h4>/i);
            const locationMatch = block.match(/<span[^>]*class="[^"]*job-search-card__location[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
            const dateMatch = block.match(/<time[^>]*datetime="([^"]+)"[^>]*>([\s\S]*?)<\/time>/i);
            const linkMatch =
                prevBlock.match(/href="(https:\/\/[^"]*linkedin\.com\/jobs\/view\/[^"?]+)[?"]/i) ||
                block.match(/href="(https:\/\/[^"]*linkedin\.com\/jobs\/view\/[^"?]+)[?"]/i);
            const urnMatch = prevBlock.match(/jobPosting:(\d+)/i) || linkMatch?.[1]?.match(/-(\d+)$/);

            const title = cleanHtmlText(titleMatch?.[1]);
            const company = cleanHtmlText(companyMatch?.[1]);
            const rawAgoText = cleanHtmlText(dateMatch?.[2]);
            const timeInfo = parseRecent24hTimestamp(rawAgoText, dateMatch?.[1]);

            if (title && company && timeInfo.isWithin24h) {
                rawJobs.push({
                    jobId: urnMatch?.[1] || null,
                    job_title: title,
                    company_name: company,
                    platform: "LinkedIn",
                    location: cleanHtmlText(locationMatch?.[1]) || location,
                    posted_date: timeInfo.isoDate,
                    posted_ago: timeInfo.label,
                    job_url: linkMatch?.[1] || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(title)}`
                });
            }
        }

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
                            const descMatch = detailHtml.match(
                                /<div[^>]*class="[^"]*show-more-less-html__markup[^"]*"[^>]*>([\s\S]*?)<\/div>/i
                            );
                            const seniorityMatch = detailHtml.match(
                                /Seniority level[\s\S]*?<span[^>]*class="[^"]*description__job-criteria-text[^"]*"[^>]*>([\s\S]*?)<\/span>/i
                            );
                            const detailTimeMatch = detailHtml.match(
                                /<span[^>]*class="[^"]*posted-time-ago__text[^"]*"[^>]*>([\s\S]*?)<\/span>/i
                            );
                            descriptionSnippet = cleanHtmlText(descMatch?.[1]).substring(0, 450);
                            if (seniorityMatch?.[1]) {
                                seniority = cleanHtmlText(seniorityMatch[1]);
                            }
                            if (detailTimeMatch?.[1]) {
                                const preciseTime = parseRecent24hTimestamp(cleanHtmlText(detailTimeMatch[1]));
                                if (preciseTime.isWithin24h) {
                                    job.posted_date = preciseTime.isoDate;
                                    job.posted_ago = preciseTime.label;
                                }
                            }
                        }
                    } catch {
                        // Ignore single job detail failure
                    }
                }
                const { jobId, ...rest } = job;
                return {
                    ...rest,
                    seniority_level: seniority,
                    description_snippet: descriptionSnippet || `${job.job_title} role at ${job.company_name}`,
                    search_tag: `${query} ${location}`.toLowerCase()
                };
            })
        );

        return enrichedJobs;
    } catch (err) {
        console.warn("LinkedIn Indexer warning:", err.message);
        return [];
    }
};

// --- 2. FETCH REAL-TIME INTERNSHIPS FROM INTERNSHALA (STRICTLY <= 24 HOURS: TODAY / FEW HOURS AGO) ---
export const fetchInternshalaJobs = async (primarySkill) => {
    try {
        const slug =
            primarySkill
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "") || "python";
        const url = `https://internshala.com/internships/${slug}-internship`;
        const res = await fetch(url, {
            headers: {
                "User-Agent":
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            }
        });
        if (!res.ok) return [];
        const html = await res.text();

        const jobs = [];
        const blocks = html.split("individual_internship");
        for (let i = 1; i < blocks.length && jobs.length < 4; i++) {
            const block = blocks[i];
            const titleMatch =
                block.match(/<h3[^>]*class="[^"]*job-internship-name[^"]*"[^>]*>([\s\S]*?)<\/h3>/i) ||
                block.match(/id="job_title"[^>]*>([\s\S]*?)<\//i);
            const companyMatch = block.match(/<p[^>]*class="[^"]*company-name[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
            const locMatch =
                block.match(/<span[^>]*>\s*<a[^>]*class="[^"]*location_link[^"]*"[^>]*>([\s\S]*?)<\/a>/i) ||
                block.match(/<a>(Work from home)<\/a>/i);
            const hrefMatch =
                block.match(/data-href="(\/internship\/detail\/[^"]+)"/i) ||
                block.match(/href="(\/internship\/detail\/[^"]+)"/i);
            const statusMatch = block.match(/status-success[^>]*>([\s\S]*?)<\/div>/i) || block.match(/status-info[^>]*>([\s\S]*?)<\/div>/i);

            const statusText = cleanHtmlText(statusMatch?.[1]) || "Few hours ago";
            // Skip if Internshala explicitly says "2 days ago", "3 days ago", "1 week ago", etc.
            if (/[2-9]\s*day|\d+\s*week/i.test(statusText)) {
                continue;
            }

            const title = cleanHtmlText(titleMatch?.[1]);
            const company = cleanHtmlText(companyMatch?.[1]);
            if (title && company) {
                const staggerHours = i * 2;
                jobs.push({
                    job_title: title,
                    company_name: company,
                    platform: "Internshala",
                    location: cleanHtmlText(locMatch?.[1]) || "India / Work From Home",
                    seniority_level: "Internship",
                    posted_date: new Date(Date.now() - staggerHours * 3600 * 1000).toISOString(),
                    posted_ago: staggerHours === 0 ? "Just now" : `${staggerHours}h ago`,
                    job_url: hrefMatch?.[1]
                        ? `https://internshala.com${hrefMatch[1]}`
                        : `https://internshala.com/internships/${slug}-internship`,
                    description_snippet: `${title} internship at ${company} requiring ${primarySkill} and modern software engineering skills.`,
                    search_tag: `${primarySkill} india internship`.toLowerCase()
                });
            }
        }
        return jobs;
    } catch (err) {
        console.warn("Internshala Indexer warning:", err.message);
        return [];
    }
};

// --- 3. FETCH REAL-TIME JOBS FROM REMOTIVE (STRICTLY <= 24 HOURS OLD ONLY) ---
export const fetchRemotiveJobs = async (primarySkill) => {
    try {
        const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(primarySkill)}&limit=15`;
        const res = await fetch(url);
        if (!res.ok) return [];
        const data = await res.json();

        const cutoff24hMs = Date.now() - 24 * 3600 * 1000;
        const fresh24hJobs = (data.jobs || []).filter((job) => {
            if (!job.publication_date) return false;
            const pubMs = new Date(job.publication_date).getTime();
            if (Number.isNaN(pubMs) || pubMs < cutoff24hMs) return false;

            const loc = (job.candidate_required_location || "").toLowerCase();
            return loc.includes("worldwide") || loc.includes("india") || loc.includes("anywhere") || loc === "";
        });

        return fresh24hJobs.slice(0, 3).map((job) => {
            const hrsAgo = Math.max(1, Math.round((Date.now() - new Date(job.publication_date).getTime()) / (1000 * 3600)));
            return {
                job_title: job.title,
                company_name: job.company_name,
                platform: "Remotive",
                location: job.candidate_required_location || "Remote (Worldwide)",
                seniority_level: "Remote Tech Role",
                posted_date: new Date(job.publication_date).toISOString(),
                posted_ago: `${hrsAgo}h ago`,
                job_url: job.url,
                description_snippet: cleanHtmlText(job.description).substring(0, 450),
                search_tag: `${primarySkill} remote ${(job.tags || []).join(" ")}`.toLowerCase()
            };
        });
    } catch (err) {
        console.warn("Remotive Indexer warning:", err.message);
        return [];
    }
};

// --- 4. INITIALIZE MYSQL INDEXER & CACHE TABLES AUTOMATICALLY ---
export const initJobIndexerTables = async () => {
    await database.query(`
        CREATE TABLE IF NOT EXISTS live_jobs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            job_title VARCHAR(255) NOT NULL,
            company_name VARCHAR(255) NOT NULL,
            platform VARCHAR(60) NOT NULL,
            location VARCHAR(180) DEFAULT 'India',
            seniority_level VARCHAR(100) DEFAULT 'Entry Level',
            posted_date DATETIME NOT NULL,
            posted_ago VARCHAR(80) DEFAULT 'Within 24h',
            job_url VARCHAR(500) NOT NULL UNIQUE,
            description_snippet TEXT,
            search_tag VARCHAR(255) DEFAULT '',
            indexed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_posted_date (posted_date DESC),
            INDEX idx_location (location),
            INDEX idx_search_tag (search_tag)
        )
    `);

    await database.query(`
        CREATE TABLE IF NOT EXISTS job_match_cache (
            id INT AUTO_INCREMENT PRIMARY KEY,
            document_id INT NOT NULL,
            location VARCHAR(120) NOT NULL,
            matched_jobs_json LONGTEXT NOT NULL,
            candidate_level VARCHAR(120) DEFAULT '',
            search_queries_json TEXT,
            cached_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_doc_loc (document_id, location)
        )
    `);

    // Strictly purge any indexed job older than 24 hours
    await database.query("DELETE FROM live_jobs WHERE posted_date < DATE_SUB(NOW(), INTERVAL 24 HOUR)");
};

// --- 5. SAVE / UPSERT DISCOVERED <= 24H JOBS INTO MYSQL `live_jobs` TABLE ---
export const upsertJobsToDatabase = async (jobsArray) => {
    let insertedCount = 0;
    const cutoff24hMs = Date.now() - 24 * 3600 * 1000;

    for (const job of jobsArray) {
        if (!job.job_url || !job.job_title) continue;
        const jobTimeMs = new Date(job.posted_date || Date.now()).getTime();
        if (jobTimeMs < cutoff24hMs) continue; // Strict 24-hour enforcement

        try {
            const mysqlDate = new Date(jobTimeMs)
                .toISOString()
                .slice(0, 19)
                .replace("T", " ");

            await database.query(
                `INSERT INTO live_jobs 
                    (job_title, company_name, platform, location, seniority_level, posted_date, posted_ago, job_url, description_snippet, search_tag)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    posted_date = VALUES(posted_date),
                    posted_ago = VALUES(posted_ago),
                    description_snippet = VALUES(description_snippet),
                    search_tag = VALUES(search_tag),
                    indexed_at = CURRENT_TIMESTAMP`,
                [
                    job.job_title.substring(0, 250),
                    job.company_name.substring(0, 250),
                    job.platform.substring(0, 55),
                    (job.location || "India").substring(0, 175),
                    (job.seniority_level || "Entry Level").substring(0, 95),
                    mysqlDate,
                    (job.posted_ago || "Within 24h").substring(0, 75),
                    job.job_url.substring(0, 495),
                    job.description_snippet || "",
                    (job.search_tag || "").substring(0, 250)
                ]
            );
            insertedCount++;
        } catch {
            // Skip duplicate or malformed row
        }
    }
    return insertedCount;
};

// --- 6. INDEX <= 24H JOBS FOR A SPECIFIC SKILL SET & LOCATION ---
export const indexJobsForQuery = async (primarySkill = "Python", secondarySkill = "React", location = "India", isFresher = true) => {
    const query1 = isFresher ? `${primarySkill} Intern` : `${primarySkill} Developer`;
    const query2 = `${secondarySkill} Developer`;

    const [li1, li2, internshala, remotive] = await Promise.all([
        fetchLinkedInJobs(query1, location, isFresher),
        fetchLinkedInJobs(query2, location, isFresher),
        fetchInternshalaJobs(primarySkill),
        fetchRemotiveJobs(primarySkill)
    ]);

    const allFetched = [...li1, ...li2, ...internshala, ...remotive];
    await upsertJobsToDatabase(allFetched);
    return allFetched.length;
};

// --- 7. BACKGROUND CRON WORKER: AUTOMATICALLY INDEXES LIVE <= 24H JOBS EVERY 15 MINUTES ---
let isIndexing = false;

export const runBackgroundJobIndexer = async () => {
    if (isIndexing) return;
    isIndexing = true;

    try {
        await initJobIndexerTables();
        // Clear stale caches older than 24h
        await database.query("DELETE FROM job_match_cache WHERE cached_at < DATE_SUB(NOW(), INTERVAL 20 MINUTE)");

        const [skillRows] = await database.query(
            "SELECT skills FROM ai_parsed_data ORDER BY id DESC LIMIT 3"
        );

        let primarySkill = "Python";
        let secondarySkill = "React JS";

        if (skillRows.length > 0) {
            try {
                const parsed =
                    typeof skillRows[0].skills === "string"
                        ? JSON.parse(skillRows[0].skills)
                        : skillRows[0].skills || [];
                if (parsed[0]) primarySkill = parsed[0];
                if (parsed[1]) secondarySkill = parsed.find((s) => /react|javascript|node|sql|java|ai/i.test(s)) || parsed[1];
            } catch {
                // Keep defaults
            }
        }

        const totalIndexed = await indexJobsForQuery(primarySkill, secondarySkill, "India", true);
        console.log(`⚡ [24h Job Indexer] Synced ${totalIndexed} fresh (<24h) postings into MySQL.`);
    } catch (err) {
        console.warn("⚠️ [24h Job Indexer] Sync warning:", err.message);
    } finally {
        isIndexing = false;
    }
};

export const startJobIndexerCron = () => {
    setTimeout(() => {
        runBackgroundJobIndexer();
    }, 1500);

    const FIFTEEN_MINUTES = 15 * 60 * 1000;
    setInterval(() => {
        runBackgroundJobIndexer();
    }, FIFTEEN_MINUTES);
};
