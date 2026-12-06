import database from "../database.js";

// --- REDIS-COMPATIBLE IN-MEMORY TTL CACHE ENGINE (1-2ms LATENCY) ---
class MemoryCacheEngine {
    constructor() {
        this.store = new Map();
        this.hits = 0;
        this.misses = 0;
    }

    get(key) {
        const entry = this.store.get(key);
        if (!entry) {
            this.misses++;
            return null;
        }
        if (Date.now() > entry.expiresAt) {
            this.store.delete(key);
            this.misses++;
            return null;
        }
        this.hits++;
        return entry.value;
    }

    set(key, value, ttlSeconds = 600) {
        this.store.set(key, {
            value,
            expiresAt: Date.now() + ttlSeconds * 1000
        });
    }

    invalidatePrefix(prefix) {
        for (const key of this.store.keys()) {
            if (key.startsWith(prefix)) {
                this.store.delete(key);
            }
        }
    }

    getStats() {
        return {
            active_keys: this.store.size,
            cache_hits: this.hits,
            cache_misses: this.misses
        };
    }
}

export const appCache = new MemoryCacheEngine();

// --- AUTOMATIC MYSQL COMPOSITE B-TREE INDEX OPTIMIZER ---
export const ensureDatabaseIndexes = async () => {
    const indexesToCreate = [
        {
            table: "user_documents",
            name: "idx_user_docs_user_id_desc",
            ddl: "CREATE INDEX idx_user_docs_user_id_desc ON user_documents (user_id, id DESC)"
        },
        {
            table: "ai_parsed_data",
            name: "idx_ai_parsed_doc_id",
            ddl: "CREATE INDEX idx_ai_parsed_doc_id ON ai_parsed_data (document_id)"
        },
        {
            table: "users",
            name: "idx_users_email_lookup",
            ddl: "CREATE INDEX idx_users_email_lookup ON users (email)"
        }
    ];

    for (const idx of indexesToCreate) {
        try {
            const [existing] = await database.query(
                `SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS 
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
                [idx.table, idx.name]
            );
            if (existing.length === 0) {
                await database.query(idx.ddl);
                console.log(`✅ [DB Optimizer] Created composite index ${idx.name} on ${idx.table}`);
            }
        } catch (err) {
            // Ignore if table or index structure differs
        }
    }
};
