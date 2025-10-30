import Konva from "konva";
import type { CPointType, SnappedShape } from "@/types";

type Connection = {
    line: Konva.Line;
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
    _stage: Konva.Stage;
    _connections: Map<string, Connection> = new Map();
    _shapeConnections: Map<string, Set<string>> = new Map();

    constructor(stage: Konva.Stage) {
        this._stage = stage;
    }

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

        this.removeConnectionEnd(line.id(), end);

        connection[end] = { shapeId: shape.id(), point };

        let shapeConnections = this._shapeConnections.get(shape.id());
        if (!shapeConnections) {
            shapeConnections = new Set();
            this._shapeConnections.set(shape.id(), shapeConnections);
            this.setShapeEventListener(shape);
        }
        shapeConnections.add(line.id());

        this.updatePosition(line, end, shape, point);

        this._stage.fire("create:connection", { target: connection });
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

        this._stage.fire("create:connection", { target: connection });
    }

    removeConnectionEnd(lineId: string, end: "source" | "target") {
        const connection = this._connections.get(lineId);
        if (!connection || !connection[end]) return;

        const shapeId = connection[end].shapeId;

        const shapeConnections = this._shapeConnections.get(shapeId);
        if (shapeConnections) {
            shapeConnections.delete(lineId);

            if (shapeConnections.size === 0) {
                this._shapeConnections.delete(shapeId);
            }
        }

        connection[end] = null;
    }

    createConnection({ lineId, source, target }: any) {
        let line;
        if (this._connections.has(lineId)) {
            line = this._connections.get(lineId)!.line;
        } else {
            line = this._stage.findOne(`#${lineId}`);
        }

        if (!(line instanceof Konva.Line || line instanceof Konva.Arrow)) return;

        const entries = [
            { end: "source" as const, data: source },
            { end: "target" as const, data: target },
        ];

        for (const { end, data } of entries) {
            if (!data) continue;

            let shapeConnections = this._shapeConnections.get(data.shapeId);
            if (!shapeConnections) {
                shapeConnections = new Set();
                const shape = this._stage.findOne(`#${data.shapeId}`);
                if (!shape) return;
                this._shapeConnections.set(shape.id(), shapeConnections);
                this.setShapeEventListener(shape as Konva.Shape);
                this.updatePosition(line, end, shape as Konva.Shape, data.point);
            }
            shapeConnections.add(line.id());
        }

        this._connections.set(lineId, { line, source, target });
    }

    deleteConnection(lineId: string) {
        const connection = this._connections.get(lineId);
        if (!connection) return;

        this.removeConnectionEnd(lineId, "source");
        this.removeConnectionEnd(lineId, "target");
        this._connections.delete(lineId);
    }

    update(shape: Konva.Shape) {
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
        const radius = 6 / this._stage.scaleX();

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
        shape.on("dragmove.connector transform.connector", () => {
            this.update(shape);
        });
    }

    destroy(shape: Konva.Shape) {
        if (shape instanceof Konva.Line || shape instanceof Konva.Arrow) {
            const connection = this._connections.get(shape.id());
            if (!connection) return;

            this.removeConnectionEnd(shape.id(), "source");
            this.removeConnectionEnd(shape.id(), "target");
            this._connections.delete(shape.id());

            this._stage.fire("create:connection", { target: connection, local: true });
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

                this._stage.fire("create:connection", { target: connection, local: true });
            }

            shape.off(".connector");
            this._shapeConnections.delete(shape.id());
        }
    }
}
