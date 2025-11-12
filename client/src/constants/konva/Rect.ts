import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import type { GetSet } from "konva/lib/types";
import type { TextConfig } from "./Text";
import { Shape } from "@/constants/config";

export type RectConfig = TextConfig & {
    cornerRadius?: number;
};

export class Rect extends Konva.Shape {
    constructor(config?: RectConfig) {
        super(config);
    }

    _sceneFunc(context: Konva.Context) {
        const cornerRadius = this.cornerRadius(),
            width = this.width(),
            height = this.height();

        context.beginPath();

        if (!cornerRadius) {
            context.rect(0, 0, width, height);
        } else {
            context.roundRect(0, 0, width, height, cornerRadius);
        }
        context.closePath();
        context.fillStrokeShape(this);
    }

    declare cornerRadius: GetSet<number, this>;
}

Rect.prototype.className = Shape.Rect;
_registerNode(Rect);

Factory.addGetterSetter(Rect, "cornerRadius", 0);
