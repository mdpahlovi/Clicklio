import Konva from "konva";
import type { Connection } from "@/types";

type Connector = {
    line: Konva.Line;
    connectFrom: "start" | "end";
    connectTo: "left-middle" | "right-middle" | "top-center" | "bottom-center";
};

export class ConnectorHelper {
    _connectors: WeakMap<Konva.Shape, Array<Connector>>;

    constructor() {
        this._connectors = new WeakMap<Konva.Shape, Array<Connector>>();
    }

    createConnector(line: Konva.Shape, connect: Connection) {
        if (line instanceof Konva.Line || line instanceof Konva.Arrow) {
            const connectFrom = this.getConnectFrom(line, connect);

            const connector = this._connectors.get(connect.shape);

            if (!connector) {
                this._connectors.set(connect.shape, [{ line, connectFrom, connectTo: connect.connectTo }]);
            } else {
                connector.push({ line, connectFrom, connectTo: connect.connectTo });
            }
        }
    }

    getPointAt(shape: Konva.Shape, connectTo: Connection["connectTo"]) {
        switch (connectTo) {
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

    getConnectFrom(line: Konva.Line, connect: Connection): "start" | "end" {
        const points = line.points();
        const cPoint = this.getPointAt(connect.shape, connect.connectTo);
        const radius = 6;

        const startDistance = Math.sqrt(Math.pow(points[0] - cPoint.x, 2) + Math.pow(points[1] - cPoint.y, 2));

        const endX = points[points.length - 2];
        const endY = points[points.length - 1];
        const endDistance = Math.sqrt(Math.pow(endX - cPoint.x, 2) + Math.pow(endY - cPoint.y, 2));

        if (startDistance <= radius) {
            return "start";
        } else if (endDistance <= radius) {
            return "end";
        } else {
            return startDistance < endDistance ? "start" : "end";
        }
    }

    updateConnectedLines(shape: Konva.Shape) {
        const connectors = this._connectors.get(shape);

        if (!connectors || connectors.length === 0) {
            return;
        }

        connectors.forEach((connector) => {
            const { line, connectFrom, connectTo } = connector;

            const newPoint = this.getPointAt(shape, connectTo);

            const points = line.points();

            if (connectFrom === "start") {
                points[0] = newPoint.x;
                points[1] = newPoint.y;
            } else {
                points[points.length - 2] = newPoint.x;
                points[points.length - 1] = newPoint.y;
            }

            line.points(points);
        });
    }
}
