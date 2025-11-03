import Konva from "konva";
import { NoSnapping } from "@/constants/config";
import { getCanvasNodes } from "@/utils/utils";

export type ClosePoint =
    | {
          lineGuide: number;
          offset: number;
          direction: "V";
      }
    | {
          lineGuide: number;
          offset: number;
          direction: "H";
      };

export class SnapHelper {
    stage: Konva.Stage;
    vPoints: Set<number>;
    hPoints: Set<number>;
    closePoints: Array<ClosePoint> = [];

    constructor(stage: Konva.Stage, nodes: Array<Konva.Shape>) {
        this.stage = stage;

        const transform = stage.getAbsoluteTransform().copy().invert();
        const topLeft = transform.point({ x: 0, y: 0 });
        const bottomRight = transform.point({ x: stage.width(), y: stage.height() });

        this.vPoints = new Set([topLeft.x, (topLeft.x + bottomRight.x) / 2, bottomRight.x]);
        this.hPoints = new Set([topLeft.y, (topLeft.y + bottomRight.y) / 2, bottomRight.y]);

        for (const node of getCanvasNodes(stage)) {
            if (NoSnapping.has(node.className)) continue;
            if (nodes.includes(node as Konva.Shape)) continue;

            if (node instanceof Konva.Line) {
                const points = node.points();
                const x = node.x();
                const y = node.y();

                this.vPoints.add(points[0] + x);
                this.vPoints.add(points[2] + x);
                this.hPoints.add(points[1] + y);
                this.hPoints.add(points[3] + y);
            } else {
                const x = node.x();
                const y = node.y();
                const width = node.width();
                const height = node.height();

                const halfStroke = (node.getAttr("strokeWidth") || 0) / 2;

                this.vPoints.add(x - halfStroke);
                this.vPoints.add(x + width / 2);
                this.vPoints.add(x + width + halfStroke);
                this.hPoints.add(y - halfStroke);
                this.hPoints.add(y + height / 2);
                this.hPoints.add(y + height + halfStroke);
            }
        }
    }

    detectSnapPoints(tNode: Konva.Shape) {
        if (NoSnapping.has(tNode.className)) return null;

        this.closePoints = [];

        const tNodeVPoints: Array<{ guide: number; offset: number }> = [];
        const tNodeHPoints: Array<{ guide: number; offset: number }> = [];

        const sTolerance = 4 / this.stage.scaleX();

        if (tNode.name().includes("anchor_")) {
            const x = tNode.x();
            const y = tNode.y();

            tNodeVPoints.push({ guide: x, offset: 0 });
            tNodeHPoints.push({ guide: y, offset: 0 });
        } else if (tNode instanceof Konva.Line) {
            const points = tNode.points();
            const x = tNode.x();
            const y = tNode.y();

            tNodeVPoints.push({ guide: points[0] + x, offset: -points[0] }, { guide: points[2] + x, offset: -points[2] });
            tNodeHPoints.push({ guide: points[1] + y, offset: -points[1] }, { guide: points[3] + y, offset: -points[3] });
        } else {
            const x = tNode.x();
            const y = tNode.y();
            const width = tNode.width();
            const height = tNode.height();

            const halfStroke = (tNode.getAttr("strokeWidth") || 0) / 2;

            tNodeVPoints.push(
                { guide: x - halfStroke, offset: halfStroke },
                { guide: x + width / 2, offset: -(width / 2) },
                { guide: x + width + halfStroke, offset: -(width + halfStroke) }
            );
            tNodeHPoints.push(
                { guide: y - halfStroke, offset: halfStroke },
                { guide: y + height / 2, offset: -(height / 2) },
                { guide: y + height + halfStroke, offset: -(height + halfStroke) }
            );
        }

        let bestVDefer = Infinity;

        vSearch: for (const g of this.vPoints) {
            for (const anchor of tNodeVPoints) {
                const diff = Math.abs(g - anchor.guide);
                if (diff < bestVDefer && diff < sTolerance) {
                    bestVDefer = diff;
                    this.closePoints.push({
                        lineGuide: g,
                        offset: anchor.offset,
                        direction: "V" as const,
                    });
                    if (bestVDefer === 0) break vSearch;
                }
            }
        }

        let bestHDefer = Infinity;

        hSearch: for (const g of this.hPoints) {
            for (const anchor of tNodeHPoints) {
                const diff = Math.abs(g - anchor.guide);
                if (diff < bestHDefer && diff < sTolerance) {
                    bestHDefer = diff;
                    this.closePoints.push({
                        lineGuide: g,
                        offset: anchor.offset,
                        direction: "H" as const,
                    });
                    if (bestHDefer === 0) break hSearch;
                }
            }
        }

        const snapPoints = tNode.position();
        for (const cp of this.closePoints) {
            if (cp.direction === "H") {
                snapPoints.y = cp.lineGuide + cp.offset;
            } else {
                snapPoints.x = cp.lineGuide + cp.offset;
            }
        }

        return snapPoints;
    }

    deleteLinePoints() {
        const linePoints: Array<Array<number>> = [];

        const transform = this.stage.getAbsoluteTransform().copy().invert();
        const topLeft = transform.point({ x: 0, y: 0 });
        const bottomRight = transform.point({ x: this.stage.width(), y: this.stage.height() });

        for (const g of this.closePoints) {
            if (g.direction === "H") {
                linePoints.push([topLeft.x, g.lineGuide, bottomRight.x, g.lineGuide]);
            } else {
                linePoints.push([g.lineGuide, topLeft.y, g.lineGuide, bottomRight.y]);
            }
        }

        return linePoints;
    }
}
