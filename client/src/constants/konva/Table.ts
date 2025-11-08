import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Text } from "./Text";
import { Shape } from "@/constants/config";

export class Table extends Konva.Group {
    constructor(config: Konva.GroupConfig) {
        super(config);

        this._createTable();
    }

    _createTable() {
        const rows = this.getAttr("rows") || 2;
        const columns = this.getAttr("columns") || 2;
        const cellWidth = this.width() / columns;
        const cellHeight = this.height() / rows;

        const fill = this.getAttr("fill") || "#FFFFFF";
        const stroke = this.getAttr("stroke") || "#000000";
        const strokeWidth = this.getAttr("strokeWidth") || 1;

        const background = new Konva.Rect({
            x: 0,
            y: 0,
            width: this.width(),
            height: this.height(),
            fill,
            stroke,
            strokeWidth,
        });
        this.add(background);

        for (let i = 1; i < rows; i++) {
            const hLine = new Konva.Line({
                points: [0, i * cellHeight, this.width(), i * cellHeight],
                stroke,
                strokeWidth,
            });

            this.add(hLine);
        }

        for (let j = 1; j < columns; j++) {
            const vLine = new Konva.Line({
                points: [j * cellWidth, 0, j * cellWidth, this.height()],
                stroke,
                strokeWidth,
            });

            this.add(vLine);
        }

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < columns; j++) {
                const text = new Text({
                    x: j * cellWidth,
                    y: i * cellHeight,
                    width: cellWidth,
                    height: cellHeight,
                    text: "",
                    fontSize: 16,
                    fontFamily: "Poppins",
                    lineHeight: 1.2,
                    padding: 6,
                    id: `${this.id()}-cell-${i}-${j}`,
                    name: "table-text",
                });

                this.add(text);
            }
        }
    }
}

Table.prototype.className = Shape.Table;
_registerNode(Table);
