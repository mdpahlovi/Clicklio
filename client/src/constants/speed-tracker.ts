export class SpeedTracker {
    private positions: Array<{ x: number; y: number; time: number }> = [];
    private readonly maxAge = 100;

    update(x: number, y: number) {
        const now = performance.now();
        this.positions.push({ x, y, time: now });

        const cutoff = now - this.maxAge;
        while (this.positions.length > 1 && this.positions[0].time < cutoff) {
            this.positions.shift();
        }
    }

    getSpeed(): number {
        if (this.positions.length < 2) return 0;

        let totalVx = 0;
        let totalVy = 0;
        let totalWeight = 0;

        for (let i = 1; i < this.positions.length; i++) {
            const curr = this.positions[i];
            const prev = this.positions[i - 1];
            const dt = curr.time - prev.time;

            if (dt > 0) {
                const weight = dt;
                totalVx += ((curr.x - prev.x) / dt) * weight;
                totalVy += ((curr.y - prev.y) / dt) * weight;
                totalWeight += weight;
            }
        }

        if (totalWeight === 0) return 0;

        const vx = (totalVx / totalWeight) * 1000;
        const vy = (totalVy / totalWeight) * 1000;
        const speed = Math.sqrt(vx * vx + vy * vy);

        return speed;
    }

    reset() {
        this.positions = [];
    }
}
