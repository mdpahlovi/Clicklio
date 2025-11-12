import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import { Util } from "konva/lib/Util";
import { getNumberOrArrayOfNumbersValidator } from "konva/lib/Validators";
import { Text } from "./Text";
import type { GetSet } from "konva/lib/types";
import type { TextConfig } from "./Text";
import type Konva from "konva";
import { Shape } from "@/constants/config";

export type RectConfig = TextConfig & {
    cornerRadius?: number | Array<number>;
};

export class Rect extends Text {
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
            Util.drawRoundedRectPath(context, width, height, cornerRadius);
        }
        context.closePath();
        context.fillStrokeShape(this);

        super._sceneFunc(context);
    }

    declare cornerRadius: GetSet<number | Array<number>, this>;
}

Rect.prototype.className = Shape.Rect;
_registerNode(Rect);

Factory.addGetterSetter(Rect, "cornerRadius", 0, getNumberOrArrayOfNumbersValidator(4));
