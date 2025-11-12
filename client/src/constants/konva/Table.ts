import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Rect } from "./Rect";
import { Shape } from "@/constants/config";

export class Table extends Konva.Group {
    constructor(config: Konva.GroupConfig) {
        super(config);
    }

    createTable() {
        const rows = this.getAttr("rows") || 2;
        const columns = this.getAttr("columns") || 2;
        const cellWidth = this.width() / columns;
        const cellHeight = this.height() / rows;

        const stroke = this.getAttr("stroke") || "#CCCCCC";
        const strokeWidth = this.getAttr("strokeWidth") || 1;
        const cornerRadius = this.getAttr("cornerRadius") || 8;

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < columns; j++) {
                const fill = i % 2 === 0 ? "#FFFFFF" : "#F5F5F5";

                const cellCornerRadius = [0, 0, 0, 0];

                if (i === 0 && j === 0) {
                    cellCornerRadius[0] = cornerRadius;
                }

                if (i === 0 && j === columns - 1) {
                    cellCornerRadius[1] = cornerRadius;
                }

                if (i === rows - 1 && j === columns - 1) {
                    cellCornerRadius[2] = cornerRadius;
                }

                if (i === rows - 1 && j === 0) {
                    cellCornerRadius[3] = cornerRadius;
                }

                const rect = new Rect({
                    x: j * cellWidth,
                    y: i * cellHeight,
                    width: cellWidth,
                    height: cellHeight,
                    fill,
                    stroke,
                    strokeWidth,
                    cornerRadius: cellCornerRadius,
                    align: "center",
                    verticalAlign: "middle",
                    padding: 8,
                    id: `${this.id()}-cell-${i}-${j}`,
                });

                this.add(rect);
            }
        }
    }

    toObject() {
        const object = super.toObject();

        object.children = this.children.map((child) => child.id());
        return object;
    }

    toChildren() {
        return this.children.map((child) => child.toObject());
    }
}

Table.prototype.className = Shape.Table;
_registerNode(Table);
