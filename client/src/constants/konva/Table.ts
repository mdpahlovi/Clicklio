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

        this.on("rowsChange columnsChange", () => {
            this.createTable();
        });
    }

    createTable() {
        const newRows = Number(this.rows()) || 3;
        const newColumns = Number(this.columns()) || 2;

        const existingCells = new Map<string, Rect>();
        this.children?.forEach((node) => {
            if (node.name() && node.name().startsWith("cell-")) {
                existingCells.set(node.name(), node as Rect);
            }
        });

        const rowData: { y: number; height: number }[] = [];
        const colData: { x: number; width: number }[] = [];

        const defaultWidth = 256;
        const defaultHeight = 56;

        for (let i = 1; i <= newRows; i++) {
            const cellName = `cell-${i}-1`;
            if (existingCells.has(cellName)) {
                const cell = existingCells.get(cellName)!;
                rowData[i] = { y: cell.y(), height: cell.height() };
            } else {
                const prev = rowData[i - 1];
                if (prev) {
                    rowData[i] = { y: prev.y + prev.height, height: prev.height };
                } else {
                    rowData[i] = { y: 0, height: defaultHeight };
                }
            }
        }

        for (let j = 1; j <= newColumns; j++) {
            const cellName = `cell-1-${j}`;
            if (existingCells.has(cellName)) {
                const cell = existingCells.get(cellName)!;
                colData[j] = { x: cell.x(), width: cell.width() };
            } else {
                const prev = colData[j - 1];
                if (prev) {
                    colData[j] = { x: prev.x + prev.width, width: prev.width };
                } else {
                    colData[j] = { x: 0, width: defaultWidth };
                }
            }
        }

        existingCells.forEach((cell, name) => {
            const parts = name.split("-");
            const r = parseInt(parts[1], 10);
            const c = parseInt(parts[2], 10);
            if (r > newRows || c > newColumns) {
                cell.destroy();
                existingCells.delete(name);
            }
        });

        for (let i = 1; i <= newRows; i++) {
            for (let j = 1; j <= newColumns; j++) {
                const name = `cell-${i}-${j}`;
                let cell = existingCells.get(name);

                const cellCornerRadius = [0, 0, 0, 0];
                if (i === 1 && j === 1) cellCornerRadius[0] = 8;
                if (i === 1 && j === newColumns) cellCornerRadius[1] = 8;
                if (i === newRows && j === newColumns) cellCornerRadius[2] = 8;
                if (i === newRows && j === 1) cellCornerRadius[3] = 8;

                if (!cell) {
                    const fill = (i - 1) % 2 === 0 ? "#FFFFFF" : "#F5F5F5";
                    cell = new Rect({
                        x: colData[j].x,
                        y: rowData[i].y,
                        width: colData[j].width,
                        height: rowData[i].height,
                        fill,
                        stroke: "#000000",
                        strokeWidth: 0.5,
                        cornerRadius: cellCornerRadius,
                        align: "center",
                        verticalAlign: "middle",
                        padding: 8,
                        id: uuid(),
                        name: name,
                    });
                    this.add(cell);
                } else {
                    cell.setAttrs({
                        cornerRadius: cellCornerRadius,
                        x: colData[j].x,
                        y: rowData[i].y,
                        width: colData[j].width,
                        height: rowData[i].height,
                    });
                }
            }
        }

        const totalWidth = colData[newColumns] ? colData[newColumns].x + colData[newColumns].width : defaultWidth * newColumns;
        const totalHeight = rowData[newRows] ? rowData[newRows].y + rowData[newRows].height : defaultHeight * newRows;

        this.setAttrs({
            width: totalWidth,
            height: totalHeight,
        });
    }

    declare rows: GetSet<number, this>;
    declare columns: GetSet<number, this>;
}

Table.prototype.className = Shape.Table;
_registerNode(Table);

Factory.addGetterSetter(Table, "rows", 0);
Factory.addGetterSetter(Table, "columns", 0);
