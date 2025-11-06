import Konva from "konva";
import type { PortEnds } from "@/constants/snap-helper/types";
import { getLayer } from "@/utils/utils";

type Connection = {
    line: Konva.Line;
    source: PortEnds | null;
    target: PortEnds | null;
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

    getConnectionLines(shapes: Array<Konva.Shape>) {
        const line = [];
        for (const shape of shapes) {
            const shapeConnection = this._shapeConnections.get(shape.id());
            if (!shapeConnection) return [];

            for (const lineId of shapeConnection.connections) {
                const connection = this._connections.get(lineId);
                if (!connection) continue;
                line.push(connection.line);
            }
        }

        return line;
    }

    setConnection(line: Konva.Shape, ports: { source?: PortEnds; target?: PortEnds }) {
        const layer = getLayer(this._stage, "Content");

        if (!(line instanceof Konva.Line)) return;

        let connection = this._connections.get(line.id());
        if (!connection) {
            connection = {
                line,
                source: null,
                target: null,
            };
            this._connections.set(line.id(), connection);
            line.draggable(false);
        }

        for (const ends of ["source", "target"] as const) {
            const data = ports[ends];
            if (!data || connection[ends]) continue;

            let shapeConnection = this._shapeConnections.get(data.shapeId);
            if (!shapeConnection) {
                const shape = layer.findOne<Konva.Shape>(`#${data.shapeId}`);
                if (!shape) continue;
                shapeConnection = { shape, connections: new Set() };
                this._shapeConnections.set(shape.id(), shapeConnection);
                this.setShapeEventListener(shape);
            }
            shapeConnection.connections.add(line.id());

            connection[ends] = data;
        }

        this.updatePosition(line.id());

        this._stage.fire("create:connection", { target: connection });
    }

    removeConnection(lineId: string, end?: "source" | "target") {
        const connection = this._connections.get(lineId);
        if (!connection) return;

        if (!end) {
            this.removeConnectionEnd(lineId, "source");
            this.removeConnectionEnd(lineId, "target");
            this._connections.delete(lineId);
            connection.line.draggable(true);
        } else {
            this.removeConnectionEnd(lineId, end);

            if (!connection.source && !connection.target) {
                this._connections.delete(lineId);
                connection.line.draggable(true);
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
        const layer = getLayer(this._stage, "Content");

        let line;
        if (this._connections.has(lineId)) {
            line = this._connections.get(lineId)!.line;
        } else {
            line = layer.findOne(`#${lineId}`);
        }

        if (!(line instanceof Konva.Line)) return;

        for (const data of [source, target]) {
            if (!data) continue;

            let shapeConnection = this._shapeConnections.get(data.shapeId);
            if (!shapeConnection) {
                const shape = layer.findOne<Konva.Shape>(`#${data.shapeId}`);
                if (!shape) return;
                shapeConnection = { shape, connections: new Set() };
                this._shapeConnections.set(shape.id(), shapeConnection);
                this.setShapeEventListener(shape);
            }
            shapeConnection.connections.add(line.id());
        }

        this._connections.set(lineId, { line, source, target });
        line.draggable(false);

        this.updatePosition(lineId);
    }

    deleteConnection(lineId: string) {
        const connection = this._connections.get(lineId);
        if (!connection) return;

        this.removeConnectionEnd(lineId, "source");
        this.removeConnectionEnd(lineId, "target");
        this._connections.delete(lineId);
        connection.line.draggable(true);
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

    private getConnectionPoint(line: Konva.Line, fallbackPos: { x: number; y: number }, connection?: PortEnds | null) {
        if (!connection) return fallbackPos;

        const shape = this._shapeConnections.get(connection.shapeId)?.shape;
        if (!shape) return fallbackPos;

        const width = shape.width();
        const height = shape.height();
        const point = { x: 0, y: 0 };

        switch (connection.side) {
            case "left":
                point.x = shape.x();
                point.y = shape.y() + height / 2;
                break;
            case "right":
                point.x = shape.x() + width;
                point.y = shape.y() + height / 2;
                break;
            case "top":
                point.x = shape.x() + width / 2;
                point.y = shape.y();
                break;
            case "bottom":
                point.x = shape.x() + width / 2;
                point.y = shape.y() + height;
                break;
        }

        return {
            x: point.x - line.x(),
            y: point.y - line.y(),
            side: connection.side,
        };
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
            connection.line.draggable(true);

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
                    connection.line.draggable(true);
                }

                this._stage.fire("create:connection", { target: connection });
            }

            this._shapeConnections.delete(shape.id());
        }
    }
}
