import Konva from "konva";
import { _registerNode } from "konva/lib/Global";

export class GridLayer extends Konva.Layer {
    private shape: Konva.Shape | null = null;

    constructor(config?: Konva.LayerConfig) {
        super(config);

        this.createGrid();
    }

    private createGrid(): void {
        if (this.shape) {
            this.shape.destroy();
        }

        this.shape = new Konva.Shape({
            sceneFunc: (context, shape) => {
                this.drawGrid(context, shape);
            },
            spacing: 20,
            radius: 1,
            fill: "rgba(0, 0, 0, 0.25)",
            listening: false,
            perfectDrawEnabled: false,
        });

        this.add(this.shape);
    }

    private drawGrid(context: Konva.Context, shape: Konva.Shape): void {
        const stage = this.getStage();

        const stageWidth = stage.width();
        const stageHeight = stage.height();
        const scale = stage.scaleX();
        const stagePos = stage.position();

        const viewportX = -stagePos.x / scale;
        const viewportY = -stagePos.y / scale;
        const viewportWidth = stageWidth / scale;
        const viewportHeight = stageHeight / scale;

        const spacing = (shape.getAttr("spacing") as number) || 20;
        const radius = (shape.getAttr("radius") as number) || 1;

        const padding = spacing * 2;
        const startX = Math.floor((viewportX - padding) / spacing) * spacing;
        const startY = Math.floor((viewportY - padding) / spacing) * spacing;
        const endX = Math.ceil((viewportX + viewportWidth + padding) / spacing) * spacing;
        const endY = Math.ceil((viewportY + viewportHeight + padding) / spacing) * spacing;

        let skipFactor = 1;
        if (scale < 0.5) {
            skipFactor = Math.ceil(1 / scale);
        }

        context.beginPath();

        for (let x = startX; x <= endX; x += spacing * skipFactor) {
            for (let y = startY; y <= endY; y += spacing * skipFactor) {
                if (
                    x >= viewportX - spacing &&
                    x <= viewportX + viewportWidth + spacing &&
                    y >= viewportY - spacing &&
                    y <= viewportY + viewportHeight + spacing
                ) {
                    context.moveTo(x + radius, y);
                    context.arc(x, y, radius, 0, Math.PI * 2);
                }
            }
        }

        context.fillStrokeShape(shape);
    }
}

GridLayer.prototype.className = "GridLayer";
_registerNode(GridLayer);
