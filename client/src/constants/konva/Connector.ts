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

type ShapeConnection = {
    shape: Konva.Shape;
    connections: Set<string>;
};

export class Connector {
    _stage: Konva.Stage;
    _connections: Map<string, Connection> = new Map();
    _shapeConnections: Map<string, ShapeConnection> = new Map();

    constructor(stage: Konva.Stage) {
        this._stage = stage;
    }

    getConnection(shape: Konva.Shape) {
        const shapeConnection = this._shapeConnections.get(shape.id());
        if (!shapeConnection) return [];

        const line = [];
        for (const lineId of shapeConnection.connections) {
            const connection = this._connections.get(lineId);
            if (!connection) continue;
            line.push(connection.line);
        }

        return line;
    }

    setConnection(line: Konva.Shape, { shape, point }: SnappedShape) {
        if (!(line instanceof Konva.Line)) return;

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

        let shapeConnection = this._shapeConnections.get(shape.id());
        if (!shapeConnection) {
            shapeConnection = { shape, connections: new Set() };
            this._shapeConnections.set(shape.id(), shapeConnection);
            this.setShapeEventListener(shape);
        }
        shapeConnection.connections.add(line.id());

        this.updatePosition(line.id());

        this._stage.fire("create:connection", { target: connection });
    }

    removeConnection(line: Konva.Shape, end?: "source" | "target") {
        if (!(line instanceof Konva.Line)) return;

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

        const shapeConnection = this._shapeConnections.get(shapeId);
        if (shapeConnection) {
            shapeConnection.connections.delete(lineId);

            if (shapeConnection.connections.size === 0) {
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

        if (!(line instanceof Konva.Line)) return;

        for (const data of [source, target]) {
            if (!data) continue;

            let shapeConnection = this._shapeConnections.get(data.shapeId);
            if (!shapeConnection) {
                const shape = this._stage.findOne<Konva.Shape>(`#${data.shapeId}`);
                if (!shape) return;
                shapeConnection = { shape, connections: new Set() };
                this._shapeConnections.set(shape.id(), shapeConnection);
                this.setShapeEventListener(shape);
            }
            shapeConnection.connections.add(line.id());
        }

        this._connections.set(lineId, { line, source, target });

        this.updatePosition(lineId);
    }

    deleteConnection(lineId: string) {
        const connection = this._connections.get(lineId);
        if (!connection) return;

        this.removeConnectionEnd(lineId, "source");
        this.removeConnectionEnd(lineId, "target");
        this._connections.delete(lineId);
    }

    update(shape: Konva.Shape) {
        const shapeConnection = this._shapeConnections.get(shape.id());
        if (!shapeConnection) return;

        for (const lineId of shapeConnection.connections) {
            this.updatePosition(lineId);
        }
    }

    updatePosition(lineId: string) {
        const connection = this._connections.get(lineId);
        if (!connection) return;

        const points = connection.line.points();

        const sourcePoint = this.getConnectionPoint(connection.line, { x: points[0], y: points[1] }, connection.source);
        const targetPoint = this.getConnectionPoint(connection.line, { x: points[2], y: points[3] }, connection.target);

        connection.line.points([sourcePoint.x, sourcePoint.y, targetPoint.x, targetPoint.y]);
    }

    private getConnectionPoint(
        line: Konva.Line,
        fallbackPos: { x: number; y: number },
        connection?: { shapeId: string; point: CPointType } | null
    ): { x: number; y: number; point?: CPointType } {
        if (!connection) return fallbackPos;

        const shape = this._shapeConnections.get(connection.shapeId)?.shape;
        if (!shape) return fallbackPos;

        const pos = this.getPosition(line, shape, connection.point);
        return { x: pos.x, y: pos.y, point: connection.point };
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
        const sourceDistance = Math.hypot(sourceX - cPoint.x, sourceY - cPoint.y);

        const targetX = points[points.length - 2];
        const targetY = points[points.length - 1];
        const targetDistance = Math.hypot(targetX - cPoint.x, targetY - cPoint.y);

        if (sourceDistance <= radius) {
            return "source";
        } else if (targetDistance <= radius) {
            return "target";
        } else {
            return sourceDistance < targetDistance ? "source" : "target";
        }
    }

    setShapeEventListener(shape: Konva.Shape) {
        shape.on("dragmove transform", () => {
            this.update(shape);
        });
    }

    destroy(shape: Konva.Shape) {
        if (shape instanceof Konva.Line) {
            const connection = this._connections.get(shape.id());
            if (!connection) return;

            this.removeConnectionEnd(shape.id(), "source");
            this.removeConnectionEnd(shape.id(), "target");
            this._connections.delete(shape.id());

            this._stage.fire("create:connection", { target: connection });
        } else {
            const shapeConnection = this._shapeConnections.get(shape.id());
            if (!shapeConnection) return;

            for (const lineId of shapeConnection.connections) {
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

                this._stage.fire("create:connection", { target: connection });
            }

            this._shapeConnections.delete(shape.id());
        }
    }
}
