import Konva from "konva";
import type { CPointType, SnappedShape } from "@/types";

type Connection = {
    source: {
        shapeId: string;
        point: CPointType;
    } | null;
    target: {
        shapeId: string;
        point: CPointType;
    } | null;
};

export class Connector {
    _connections: Map<string, { line: Konva.Line } & Connection> = new Map();
    _shapeConnections: Map<string, Set<string>> = new Map();

    setConnection(line: Konva.Shape, { shape, point }: SnappedShape) {
        if (!(line instanceof Konva.Line || line instanceof Konva.Arrow)) return;

        const end = this.getConnectionEnd(line, shape, point);

        let connection = this._connections.get(line.id());
        if (!connection) {
            connection = {
                line,
                source: null,
                target: null,
            };
            this._connections.set(line.id(), connection);
        }

        connection[end] = { shapeId: shape.id(), point };

        let shapeConnections = this._shapeConnections.get(shape.id());
        if (!shapeConnections) {
            shapeConnections = new Set();
            this._shapeConnections.set(shape.id(), shapeConnections);
            this.setShapeEventListener(shape);
        }
        shapeConnections.add(line.id());

        this.updatePosition(line, end, shape, point);
    }

    removeConnection(line: Konva.Line, end?: "source" | "target") {
        const connection = this._connections.get(line.id());
        if (!connection) return;

        if (!end) {
            this.removeConnectionEnd(line.id(), "source");
            this.removeConnectionEnd(line.id(), "target");
            this._connections.delete(line.id());
        } else {
            this.removeConnectionEnd(line.id(), end);

            if (!connection.source && !connection.target) {
                this._connections.delete(line.id());
            }
        }
    }

    removeConnectionEnd(lineId: string, end: "source" | "target") {
        const connection = this._connections.get(lineId);
        if (!connection || !connection[end]) return;

        const shapeId = connection[end].shapeId;

        const otherEnd = end === "source" ? "target" : "source";
        const hasOtherConnection = connection[otherEnd]?.shapeId === shapeId;

        if (!hasOtherConnection) {
            const shapeConnections = this._shapeConnections.get(shapeId);
            if (shapeConnections) {
                shapeConnections.delete(lineId);

                if (shapeConnections.size === 0) {
                    this._shapeConnections.delete(shapeId);
                }
            }
        }

        connection[end] = null;
    }

    onShapeMove(shape: Konva.Shape) {
        const lineIds = this._shapeConnections.get(shape.id());
        if (!lineIds) return;

        for (const lineId of lineIds) {
            const connection = this._connections.get(lineId);
            if (!connection) continue;

            const { line, source, target } = connection;

            if (source?.shapeId === shape.id()) {
                this.updatePosition(line, "source", shape, source.point);
            }

            if (target?.shapeId === shape.id()) {
                this.updatePosition(line, "target", shape, target.point);
            }
        }
    }

    updatePosition(line: Konva.Line, end: "source" | "target", shape: Konva.Shape, point: CPointType) {
        const points = line.points();
        const cPoint = this.getPosition(line, shape, point);

        if (end === "source") {
            points[0] = cPoint.x;
            points[1] = cPoint.y;
        } else {
            points[points.length - 2] = cPoint.x;
            points[points.length - 1] = cPoint.y;
        }

        line.points(points);
    }

    getPosition(line: Konva.Line, shape: Konva.Shape, point: CPointType) {
        const width = shape.width();
        const height = shape.height();

        const cPoint = { x: 0, y: 0 };

        switch (point) {
            case "left-middle":
                cPoint.x = shape.x();
                cPoint.y = shape.y() + height / 2;
                break;
            case "right-middle":
                cPoint.x = shape.x() + width;
                cPoint.y = shape.y() + height / 2;
                break;
            case "top-center":
                cPoint.x = shape.x() + width / 2;
                cPoint.y = shape.y();
                break;
            case "bottom-center":
                cPoint.x = shape.x() + width / 2;
                cPoint.y = shape.y() + height;
                break;
        }

        return {
            x: cPoint.x - line.x(),
            y: cPoint.y - line.y(),
        };
    }

    getConnectionEnd(line: Konva.Line, shape: Konva.Shape, point: CPointType): "source" | "target" {
        const points = line.points();
        const cPoint = this.getPosition(line, shape, point);
        const radius = 6;

        const sourceX = points[0];
        const sourceY = points[1];
        const sourceDistance = Math.sqrt(Math.pow(sourceX - cPoint.x, 2) + Math.pow(sourceY - cPoint.y, 2));

        const targetX = points[points.length - 2];
        const targetY = points[points.length - 1];
        const targetDistance = Math.sqrt(Math.pow(targetX - cPoint.x, 2) + Math.pow(targetY - cPoint.y, 2));

        if (sourceDistance <= radius) {
            return "source";
        } else if (targetDistance <= radius) {
            return "target";
        } else {
            return sourceDistance < targetDistance ? "source" : "target";
        }
    }

    setShapeEventListener(shape: Konva.Shape) {
        shape.on("dragmove", () => {
            this.onShapeMove(shape);
        });

        shape.on("transform", () => {
            this.onShapeMove(shape);
        });
    }

    onShapeDelete(shape: Konva.Shape) {
        if (shape instanceof Konva.Line || shape instanceof Konva.Arrow) {
            this.removeConnection(shape);
        } else {
            const lineIds = this._shapeConnections.get(shape.id());
            if (!lineIds) return;

            for (const lineId of lineIds) {
                const connection = this._connections.get(lineId);
                if (!connection) continue;

                if (connection.source?.shapeId === shape.id()) {
                    connection.source = null;
                }

                if (connection.target?.shapeId === shape.id()) {
                    connection.target = null;
                }

                if (!connection.source && !connection.target) {
                    this._connections.delete(lineId);
                }
            }

            this._shapeConnections.delete(shape.id());
        }
    }
}
