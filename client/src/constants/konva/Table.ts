import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import { v4 as uuid } from "uuid";
import { Rect } from "./Rect";
import type { GetSet } from "konva/lib/types";
import { Shape } from "@/constants/config";

export type TableConfig = Konva.GroupConfig & {
    rows?: number;
    columns?: number;
};

export class Table extends Konva.Group {
    constructor(config: TableConfig) {
        super(config);
    }

    createTable() {
        const rows = 3;
        const columns = 2;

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
                    x: j * 256,
                    y: i * 56,
                    width: 256,
                    height: 56,
                    fill,
                    stroke: "#000000",
                    strokeWidth: 0.5,
                    cornerRadius: cellCornerRadius,
                    align: "center",
                    verticalAlign: "middle",
                    padding: 8,
                    id: uuid(),
                    name: `cell-${i + 1}-${j + 1}`,
                });

                this.add(rect);
            }
        }
    }

    declare rows: GetSet<number, this>;
    declare columns: GetSet<number, this>;
}

Table.prototype.className = Shape.Table;
_registerNode(Table);

Factory.addGetterSetter(Table, "rows", 0);
Factory.addGetterSetter(Table, "columns", 0);
