import type Konva from "konva";
import type { Connection } from "@/types";

type Connector = {
    line: Konva.Line;
    connectFrom: "start" | "end";
    connectTo: Connection["connectTo"];
};

export class ConnectorHelper {
    _connectors: WeakMap<Konva.Shape, Array<Connector>>;

    constructor() {
        this._connectors = new WeakMap<Konva.Shape, Array<Connector>>();
    }

    createConnector(line: Konva.Line, connect: Connection) {
        const connectFrom = this.getConnectFrom(line, connect);

        const connector = this._connectors.get(connect.shape);

        if (!connector) {
            this._connectors.set(connect.shape, [{ line, connectFrom, connectTo: connect.connectTo }]);
        } else {
            connector.push({ line, connectFrom, connectTo: connect.connectTo });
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

    getConnectFrom(line: Konva.Line, connect: Connection) {
        const points = line.points();
        const cPoint = this.getPointAt(line, connect.connectTo);

        if (points[0] === cPoint.x && points[1] === cPoint.y) {
            return "start";
        } else {
            return "end";
        }
    }
}
