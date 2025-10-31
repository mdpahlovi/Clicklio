import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export type GridType = "lines" | "dots";

export interface GridLayerConfig extends Konva.LayerConfig {
    gridType?: GridType;
    gridColor?: string;
    gridSize?: number;
    gridStroke?: number;
    gridDotRadius?: number;
    gridMajorEvery?: number;
    gridMajorRatio?: number;
    gridDotMaxDotsPerAxis?: number;
    enabled?: boolean;
}

export class GridLayer extends Konva.Layer {
    private gridShape: Konva.Shape | null = null;
    private config: Required<GridLayerConfig>;

    constructor(config?: GridLayerConfig) {
        super(config);

        this.config = {
            ...config,
            gridType: config?.gridType || "lines",
            gridColor: config?.gridColor || "rgba(0, 0, 0, 0.1)",
            gridSize: config?.gridSize || 20,
            gridStroke: config?.gridStroke || 0.5,
            gridDotRadius: config?.gridDotRadius || 1,
            gridMajorEvery: config?.gridMajorEvery || 5,
            gridMajorRatio: config?.gridMajorRatio || 2,
            gridDotMaxDotsPerAxis: config?.gridDotMaxDotsPerAxis || 200,
            enabled: config?.enabled !== false,
        } as Required<GridLayerConfig>;

        this.createGrid();
        this.listening(false);
    }

    private createGrid(): void {
        if (this.gridShape) {
            this.gridShape.destroy();
        }

        this.gridShape = new Konva.Shape({
            sceneFunc: (context, shape) => {
                if (!this.config.enabled) return;

                if (this.config.gridType === "lines") {
                    this.drawGridLines(context, shape);
                } else {
                    this.drawGridDots(context, shape);
                }
            },
            listening: false,
            perfectDrawEnabled: false,
        });

        this.add(this.gridShape);
    }

    private getAdaptiveSpacing(scale: number): number {
        const baseGridSpacing = this.config.gridSize;
        const minPixelSpacing = 10;
        const maxPixelSpacing = 40;

        let spacing = baseGridSpacing;
        let pixelSpacing = spacing * scale;

        // Adjust spacing based on zoom level
        while (pixelSpacing < minPixelSpacing) {
            spacing *= 2;
            pixelSpacing = spacing * scale;
        }

        while (pixelSpacing > maxPixelSpacing && spacing > baseGridSpacing / 16) {
            spacing /= 2;
            pixelSpacing = spacing * scale;
        }

        // Snap to nearest power-of-two multiple
        const logFactor = Math.round(Math.log2(spacing / baseGridSpacing));
        return baseGridSpacing * Math.pow(2, logFactor);
    }

    private getViewportBounds(scale: number, stagePos: Konva.Vector2d, stageWidth: number, stageHeight: number) {
        const viewportX = -stagePos.x / scale;
        const viewportY = -stagePos.y / scale;
        const viewportWidth = stageWidth / scale;
        const viewportHeight = stageHeight / scale;

        return { viewportX, viewportY, viewportWidth, viewportHeight };
    }

    private drawGridLines(context: Konva.Context, _: Konva.Shape): void {
        const stage = this.getStage();

        const scale = stage.scaleX();
        const stagePos = stage.position();
        const stageWidth = stage.width();
        const stageHeight = stage.height();

        const { viewportX, viewportY, viewportWidth, viewportHeight } = this.getViewportBounds(scale, stagePos, stageWidth, stageHeight);

        const spacing = this.getAdaptiveSpacing(scale);
        const strokeWidth = this.config.gridStroke / scale;
        const majorStrokeWidth = strokeWidth * this.config.gridMajorRatio;

        // Calculate grid boundaries with margin
        const margin = 2;
        const startX = Math.floor((viewportX - margin * viewportWidth) / spacing) * spacing;
        const endX = Math.ceil((viewportX + (1 + margin) * viewportWidth) / spacing) * spacing;
        const startY = Math.floor((viewportY - margin * viewportHeight) / spacing) * spacing;
        const endY = Math.ceil((viewportY + (1 + margin) * viewportHeight) / spacing) * spacing;

        context.strokeStyle = this.config.gridColor;

        // Draw vertical lines
        for (let x = startX; x <= endX; x += spacing) {
            const index = Math.round(x / spacing);
            const isHighlight = index % this.config.gridMajorEvery === 0;

            context.beginPath();
            context.moveTo(x, startY);
            context.lineTo(x, endY);
            context.lineWidth = isHighlight ? majorStrokeWidth : strokeWidth;
            context.stroke();
        }

        // Draw horizontal lines
        for (let y = startY; y <= endY; y += spacing) {
            const index = Math.round(y / spacing);
            const isHighlight = index % this.config.gridMajorEvery === 0;

            context.beginPath();
            context.moveTo(startX, y);
            context.lineTo(endX, y);
            context.lineWidth = isHighlight ? majorStrokeWidth : strokeWidth;
            context.stroke();
        }
    }

    private drawGridDots(context: Konva.Context, _: Konva.Shape): void {
        const stage = this.getStage();

        const scale = stage.scaleX();
        const stagePos = stage.position();
        const stageWidth = stage.width();
        const stageHeight = stage.height();

        const { viewportX, viewportY, viewportWidth, viewportHeight } = this.getViewportBounds(scale, stagePos, stageWidth, stageHeight);

        let spacing = this.getAdaptiveSpacing(scale);
        const radius = this.config.gridDotRadius / scale;
        const majorRadius = radius * this.config.gridMajorRatio;

        // Calculate grid boundaries with margin
        const margin = 2;
        let startX = Math.floor((viewportX - margin * viewportWidth) / spacing) * spacing;
        let endX = Math.ceil((viewportX + (1 + margin) * viewportWidth) / spacing) * spacing;
        let startY = Math.floor((viewportY - margin * viewportHeight) / spacing) * spacing;
        let endY = Math.ceil((viewportY + (1 + margin) * viewportHeight) / spacing) * spacing;

        // Adjust spacing if too many dots
        let dotCountX = Math.ceil((endX - startX) / spacing);
        let dotCountY = Math.ceil((endY - startY) / spacing);

        while ((dotCountX > this.config.gridDotMaxDotsPerAxis || dotCountY > this.config.gridDotMaxDotsPerAxis) && spacing < 1e6) {
            spacing *= 2;
            dotCountX = Math.ceil((endX - startX) / spacing);
            dotCountY = Math.ceil((endY - startY) / spacing);
        }

        // Recalculate boundaries with adjusted spacing
        startX = Math.floor((viewportX - margin * viewportWidth) / spacing) * spacing;
        endX = Math.ceil((viewportX + (1 + margin) * viewportWidth) / spacing) * spacing;
        startY = Math.floor((viewportY - margin * viewportHeight) / spacing) * spacing;
        endY = Math.ceil((viewportY + (1 + margin) * viewportHeight) / spacing) * spacing;

        // Draw all dots
        context.beginPath();
        context.fillStyle = this.config.gridColor;

        for (let x = startX; x <= endX; x += spacing) {
            for (let y = startY; y <= endY; y += spacing) {
                const indexX = Math.round(x / spacing);
                const indexY = Math.round(y / spacing);
                const isHighlightX = indexX % this.config.gridMajorEvery === 0;
                const isHighlightY = indexY % this.config.gridMajorEvery === 0;

                const dotRadius = isHighlightX || isHighlightY ? majorRadius : radius;
                context.moveTo(x + dotRadius, y);
                context.arc(x, y, dotRadius, 0, Math.PI * 2);
            }
        }
        context.fill();
    }

    public setGridType(type: GridType): void {
        this.config.gridType = type;
    }

    public getGridType(): GridType {
        return this.config.gridType;
    }

    public setGridSize(size: number): void {
        this.config.gridSize = size;
    }

    public setGridColor(color: string): void {
        this.config.gridColor = color;
    }

    public setEnabled(enabled: boolean): void {
        this.config.enabled = enabled;
        this.visible(enabled);
    }
}

GridLayer.prototype.className = "GridLayer";
_registerNode(GridLayer);
