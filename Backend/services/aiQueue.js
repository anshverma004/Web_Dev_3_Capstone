import { EventEmitter } from "events";

// --- ASYNCHRONOUS AI WORKER QUEUE & SERVER-SENT EVENTS (SSE) STREAMER ---
class AsyncAiQueue extends EventEmitter {
    constructor() {
        super();
        this.userProgress = new Map();
    }

    updateProgress(userId, payload) {
        const state = {
            userId,
            stage: payload.stage || "PROCESSING",
            percent: payload.percent ?? 50,
            detail: payload.detail || "Processing document...",
            updatedAt: new Date().toISOString()
        };
        this.userProgress.set(String(userId), state);
        this.emit(`progress:${userId}`, state);
        return state;
    }

    getProgress(userId) {
        return (
            this.userProgress.get(String(userId)) || {
                userId,
                stage: "IDLE",
                percent: 0,
                detail: "Ready for upload"
            }
        );
    }
}

export const aiQueue = new AsyncAiQueue();
