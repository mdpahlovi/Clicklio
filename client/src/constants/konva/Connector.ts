import type { PortEnds } from "@/constants/snap-helper/types";
import type Konva from "konva";
import { Line } from "@/constants/konva";
import { getLayer } from "@/utils/utils";

type ShapeConnection = {
    shape: Konva.Shape;
    connections: Set<string>;
};

export class Connector {
    _stage: Konva.Stage;
    _lineConnections: Map<string, Line> = new Map();
    _shapeConnections: Map<string, ShapeConnection> = new Map();

    constructor(stage: Konva.Stage) {
        this._stage = stage;
    }

    setConnection(line: Line, ports: { source?: PortEnds; target?: PortEnds }) {
        const layer = getLayer(this._stage, "Content");

        let connection = line.getConnection();
        if (!connection) {
            connection = {
                source: null,
                target: null,
            };
        }

        this._lineConnections.set(line.id(), line);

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

        line.setConnection(connection);

        this.updatePosition(line.id());

        this._stage.fire("create:connection", { target: line });
    }

    removeConnection(lineId: string, end?: "source" | "target") {
        const line = this._lineConnections.get(lineId);
        if (!line) return;

        if (!end) {
            this.removeConnectionEnd(lineId, "source");
            this.removeConnectionEnd(lineId, "target");
            this._lineConnections.delete(lineId);
        } else {
            this.removeConnectionEnd(lineId, end);
        }

        this._stage.fire("create:connection", { target: line });
    }

    removeConnectionEnd(lineId: string, end: "source" | "target") {
        const line = this._lineConnections.get(lineId);
        if (!line) return;

        const connection = line.getConnection();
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
        line.setConnection(connection);
    }

    createConnection(lineId: string, ports: { source: PortEnds | null; target: PortEnds | null }) {
        const layer = getLayer(this._stage, "Content");

        let line;
        if (this._lineConnections.has(lineId)) {
            line = this._lineConnections.get(lineId);
        } else {
            line = layer.findOne(`#${lineId}`);
        }

        if (!(line instanceof Line)) return;

        this._lineConnections.set(line.id(), line);

        for (const ends of ["source", "target"] as const) {
            const data = ports[ends];
            if (!data) continue;

            let shapeConnection = this._shapeConnections.get(data.shapeId);
            if (!shapeConnection) {
                const shape = layer.findOne<Konva.Shape>(`#${data.shapeId}`);
                if (!shape) continue;
                shapeConnection = { shape, connections: new Set() };
                this._shapeConnections.set(shape.id(), shapeConnection);
                this.setShapeEventListener(shape);
            }
            shapeConnection.connections.add(line.id());
        }

        line.setConnection(ports);

        this.updatePosition(lineId);
    }

    deleteConnection(lineId: string) {
        const line = this._lineConnections.get(lineId);
        if (!line) return;

        this.removeConnectionEnd(lineId, "source");
        this.removeConnectionEnd(lineId, "target");
        this._lineConnections.delete(lineId);
    }

    update(shape: Konva.Shape | Konva.Group) {
        const shapeConnection = this._shapeConnections.get(shape.id());
        if (!shapeConnection) return;

        for (const lineId of shapeConnection.connections) {
            this.updatePosition(lineId);
        }
    }

    updatePosition(lineId: string) {
        const line = this._lineConnections.get(lineId);
        if (!line) return;

        const connection = line.getConnection();
        if (!connection) return;

        const points = line.points();

        const sourcePoint = this.getConnectionPoint(line, { x: points[0], y: points[1] }, connection.source);
        const targetPoint = this.getConnectionPoint(line, { x: points[2], y: points[3] }, connection.target);

        line.points([sourcePoint.x, sourcePoint.y, targetPoint.x, targetPoint.y]);
    }

    private getConnectionPoint(line: Line, fallbackPos: { x: number; y: number }, connection?: PortEnds | null) {
        if (!connection) return fallbackPos;

        const shape = this._shapeConnections.get(connection.shapeId)?.shape;
        if (!shape) return fallbackPos;

        const point = { x: 0, y: 0 };
        const width = shape.width();
        const height = shape.height();
        const triangle = shape.className === "Triangle";

        switch (connection.side) {
            case "left":
                point.x = shape.x();
                point.y = shape.y() + height / (!triangle ? 2 : 1);
                break;
            case "right":
                point.x = shape.x() + width;
                point.y = shape.y() + height / (!triangle ? 2 : 1);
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

    setShapeEventListener(shape: Konva.Shape | Konva.Group) {
        shape.on("dragmove transform", () => {
            this.update(shape);
        });
    }

    destroy(shape: Konva.Shape | Konva.Group) {
        if (shape instanceof Line) {
            const line = this._lineConnections.get(shape.id());
            if (!line) return;

            this.removeConnectionEnd(shape.id(), "source");
            this.removeConnectionEnd(shape.id(), "target");
            this._lineConnections.delete(shape.id());

            this._stage.fire("create:connection", { target: line });
        } else {
            const shapeConnection = this._shapeConnections.get(shape.id());
            if (!shapeConnection) return;

            for (const lineId of shapeConnection.connections) {
                const line = this._lineConnections.get(lineId);
                if (!line) continue;

                const connection = line.getConnection();
                if (!connection) continue;

                if (connection.source?.shapeId === shape.id()) {
                    connection.source = null;
                }

                if (connection.target?.shapeId === shape.id()) {
                    connection.target = null;
                }

                line.setConnection(connection);

                this._stage.fire("create:connection", { target: line });
            }

            this._shapeConnections.delete(shape.id());
        }
    }
}
