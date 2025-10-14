import type { ShapeEvent } from "@/types";

export class ThrottleHelper {
    private timeouts = new Map<string, NodeJS.Timeout>();
    private lastCall = new Map<string, number>();

    constructor(
        private callback: (event: ShapeEvent) => void,
        private delay: number = 50,
    ) {}

    execute(event: ShapeEvent) {
        const key = event.shapeId;
        const now = Date.now();
        const lastTime = this.lastCall.get(key) || 0;

        const existingTimer = this.timeouts.get(key);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        if (now - lastTime >= this.delay) {
            this.callback(event);
            this.lastCall.set(key, now);
        } else {
            const timer = setTimeout(
                () => {
                    this.callback(event);
                    this.lastCall.set(key, Date.now());
                    this.timeouts.delete(key);
                },
                this.delay - (now - lastTime),
            );

            this.timeouts.set(key, timer);
        }
    }

    cleanup() {
        this.timeouts.forEach((timer) => clearTimeout(timer));
        this.timeouts.clear();
        this.lastCall.clear();
    }
}
