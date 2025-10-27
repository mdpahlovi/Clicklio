import Konva from "konva";
import type { CPointType, Connection } from "@/types";

type Connections = Array<{
    line: Konva.Line;
    edge: "source" | "target";
    point: CPointType;
}>;

export class ConnectionManager {
    connections: WeakMap<Konva.Shape, Connections> = new WeakMap();

    constructor() {}

    createConnection(line: Konva.Shape, connect: Connection) {
        if (line instanceof Konva.Line || line instanceof Konva.Arrow) {
            const edge = this.getEdge(line, connect);

            const connector = this.connections.get(connect.shape);

            if (!connector) {
                this.connections.set(connect.shape, [{ line, edge, point: connect.point }]);
            } else {
                connector.push({ line, edge, point: connect.point });
            }
        }
    }

    getPosition(shape: Konva.Shape, point: CPointType) {
        switch (point) {
            case "left-middle":
                return { x: shape.x(), y: shape.y() + shape.height() / 2 };
            case "right-middle":
                return { x: shape.x() + shape.width(), y: shape.y() + shape.height() / 2 };
            case "top-center":
                return { x: shape.x() + shape.width() / 2, y: shape.y() };
            case "bottom-center":
                return { x: shape.x() + shape.width() / 2, y: shape.y() + shape.height() };
        }
    }

    getEdge(line: Konva.Line, connect: Connection) {
        const points = line.points();
        const cPoint = this.getPosition(connect.shape, connect.point);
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

    updateConnection(shape: Konva.Shape) {
        const connectors = this.connections.get(shape);

        if (!connectors || connectors.length === 0) {
            return;
        }

        connectors.forEach((connector) => {
            const { line, edge, point } = connector;

            const points = line.points();
            const cPoint = this.getPosition(shape, point);

            if (edge === "source") {
                points[0] = cPoint.x - line.x();
                points[1] = cPoint.y - line.y();
            } else {
                points[points.length - 2] = cPoint.x - line.x();
                points[points.length - 1] = cPoint.y - line.y();
            }

            line.points(points);
        });
    }
}
