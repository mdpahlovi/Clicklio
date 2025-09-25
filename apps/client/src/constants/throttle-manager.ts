import type { ShapeEvent } from "@/types";

export class ThrottleManager {
    private throttledFunctions = new Map<string, Function & { cancel?: () => void }>();
    private cleanupTimers = new Map<string, NodeJS.Timeout>();

    constructor(
        private callback: (event: ShapeEvent) => void,
        private delay: number = 50,
    ) {}

    execute(event: ShapeEvent) {
        const key = event.shapeId;

        if (!this.throttledFunctions.has(key)) {
            let timeoutId: NodeJS.Timeout | null = null;
            let lastArgs: ShapeEvent | null = null;
            let lastCallTime = 0;

            const throttled = (event: ShapeEvent) => {
                const now = Date.now();
                const timeSinceLastCall = now - lastCallTime;

                if (timeSinceLastCall >= this.delay) {
                    this.callback(event);
                    lastCallTime = now;
                } else {
                    lastArgs = event;
                    if (!timeoutId) {
                        timeoutId = setTimeout(() => {
                            if (lastArgs) {
                                this.callback(lastArgs);
                                lastCallTime = Date.now();
                                lastArgs = null;
                            }
                            timeoutId = null;
                        }, this.delay - timeSinceLastCall);
                    }
                }
            };

            throttled.cancel = () => {
                if (timeoutId) {
                    clearTimeout(timeoutId);
                    timeoutId = null;
                }
            };

            this.throttledFunctions.set(key, throttled);
        }

        const throttledFn = this.throttledFunctions.get(key)!;
        this.scheduleCleanup(key);
        throttledFn(event);
    }

    private scheduleCleanup(key: string) {
        const existingTimer = this.cleanupTimers.get(key);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        const timer = setTimeout(() => {
            const fn = this.throttledFunctions.get(key);
            if (fn?.cancel) fn.cancel();
            this.throttledFunctions.delete(key);
            this.cleanupTimers.delete(key);
        }, 10000);

        this.cleanupTimers.set(key, timer);
    }

    cancel() {
        this.throttledFunctions.forEach((fn) => {
            if (fn.cancel) fn.cancel();
        });
        this.cleanupTimers.forEach((timer) => clearTimeout(timer));
        this.throttledFunctions.clear();
        this.cleanupTimers.clear();
    }
}
