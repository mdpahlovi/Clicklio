import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Rect } from "./Rect";
import { Text } from "./Text";
import { Shape } from "@/constants/config";

export class Table extends Konva.Group {
    _cellRects: Array<Rect> = [];
    _cellTexts: Array<Text> = [];
    _children: Array<string> = [];

    constructor(config: Konva.GroupConfig) {
        super(config);

        this._createTable();
        this._createEvent();
    }

    _createTable() {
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
                    id: `${this.id()}-cell-rect-${i}-${j}`,
                    listening: false,
                });

                this.add(rect);
                this._cellRects.push(rect);
                this._children.push(rect.id());
            }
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
                    id: `${this.id()}-cell-text-${i}-${j}`,
                });

                text.on("mouseover touchover", (e) => {
                    e.cancelBubble = true;
                });

                this.add(text);
                this._cellTexts.push(text);
                this._children.push(text.id());
            }
        }
    }
    _createEvent() {
        this.on("widthChange heightChange", () => {
            this._updateTable();
        });
    }
    _updateTable() {
        const rows = this.getAttr("rows") || 2;
        const columns = this.getAttr("columns") || 2;
        const cellWidth = this.width() / columns;
        const cellHeight = this.height() / rows;

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < columns; j++) {
                const rect = this._cellRects[i * columns + j];
                rect.setAttrs({
                    x: j * cellWidth,
                    y: i * cellHeight,
                    width: cellWidth,
                    height: cellHeight,
                });

                const text = this._cellTexts[i * columns + j];
                text.setAttrs({
                    x: j * cellWidth,
                    y: i * cellHeight,
                    width: cellWidth,
                    height: cellHeight,
                });
            }
        }
    }

    toObject() {
        const object = super.toObject();

        object.children = this._children;
        return object;
    }

    toChildren() {
        return this.children.map((child) => child.toObject());
    }
}

Table.prototype.className = Shape.Table;
_registerNode(Table);
