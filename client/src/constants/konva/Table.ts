import { Shape } from "@/constants/config";
import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import type { GetSet } from "konva/lib/types";
import { Rect } from "./Rect";

export type TableConfig = Konva.GroupConfig & {
    rows?: number;
    columns?: number;
    childId?: Array<string>;
};

const CHANGE_KONVA = "Change.konva",
    ATTR_CHANGE_LIST = ["width", "height"],
    attrChangeListLen = ATTR_CHANGE_LIST.length;

export class Table extends Konva.Group {
    constructor(config: TableConfig) {
        super(config);

        for (let n = 0; n < attrChangeListLen; n++) {
            this.on(ATTR_CHANGE_LIST[n] + CHANGE_KONVA, this.updateTable);
        }
    }

    createTable() {
        const rows = this.rows() || 2;
        const columns = this.columns() || 2;
        const cellWidth = this.width() / columns;
        const cellHeight = this.height() / rows;

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < columns; j++) {
                const fill = i % 2 === 0 ? "#FFFFFF" : "#F5F5F5";

                const cellCornerRadius = [0, 0, 0, 0];

                if (i === 0 && j === 0) {
                    cellCornerRadius[0] = 8;
                }

                if (i === 0 && j === columns - 1) {
                    cellCornerRadius[1] = 8;
                }

                if (i === rows - 1 && j === columns - 1) {
                    cellCornerRadius[2] = 8;
                }

                if (i === rows - 1 && j === 0) {
                    cellCornerRadius[3] = 8;
                }

                const rect = new Rect({
                    x: j * cellWidth,
                    y: i * cellHeight,
                    width: cellWidth,
                    height: cellHeight,
                    fill,
                    stroke: "#000000",
                    strokeWidth: 0.5,
                    cornerRadius: cellCornerRadius,
                    align: "center",
                    verticalAlign: "middle",
                    padding: 8,
                    id: `${this.id()}-cell-${i}-${j}`,
                });

                this.add(rect);
                this.childId([...this.childId(), rect.id()]);
            }
        }
    }

    updateTable() {
        const rows = this.rows() || 2;
        const columns = this.columns() || 2;
        const cellWidth = this.width() / columns;
        const cellHeight = this.height() / rows;

        if (this.children.length !== rows * columns) {
            this.destroyChildren();
            this.childId([]);

            this.createTable();
            return;
        }

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < columns; j++) {
                const cell = this.children[i * columns + j];

                if (cell) {
                    cell.setAttrs({
                        x: j * cellWidth,
                        y: i * cellHeight,
                        width: cellWidth,
                        height: cellHeight,
                    });
                }
            }
        }
    }

    toObject() {
        return Konva.Node.prototype.toObject.call(this);
    }

    toChildren() {
        return this.children.map((child) => child.toObject());
    }

    declare rows: GetSet<number, this>;
    declare columns: GetSet<number, this>;
    declare childId: GetSet<Array<string>, this>;
}

Table.prototype.className = Shape.Table;
_registerNode(Table);

Factory.addGetterSetter(Table, "rows", 3);
Factory.addGetterSetter(Table, "columns", 2);
Factory.addGetterSetter(Table, "childId", []);
