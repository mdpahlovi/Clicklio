import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import type { GetSet } from "konva/lib/types";
import { getCanvasCenter } from "@/utils/utils";
import { Shape } from "@/constants/config";

export type ImageConfig = Konva.ImageConfig & {
    imageData?: string;
};

export class Image extends Konva.Image {
    constructor(config: ImageConfig) {
        super(config);

        this._createImage();
    }

    private _createImage() {
        if (this.image()) return;

        const image = Konva.Util.createImageElement();

        image.onload = () => {
            this.image(image);
        };
        image.onerror = () => this.destroy();
        image.crossOrigin = "Anonymous";
        image.src = this.imageData();
    }

    static createFromURL(imageData: string, callback: (image: Image) => void, onError = null) {
        const image = Konva.Util.createImageElement();
        image.onload = () => {
            const shape = new Image({
                image,
            });

            callback(shape);
        };
        image.onerror = onError;
        image.crossOrigin = "Anonymous";
        image.src = imageData;
    }

    setDefaultAttrs() {
        const stage = this.getStage();
        if (!stage) return;

        const canvasCenter = getCanvasCenter(stage);
        const height = 256 * (this.height() / this.width());

        this.setAttrs({
            x: canvasCenter.x - 256 / 2,
            y: canvasCenter.y - height / 2,
            width: 256,
            height,
        });
    }

    declare imageData: GetSet<string, this>;
}

Image.prototype.className = Shape.Image;
_registerNode(Image);

Factory.addGetterSetter(Image, "imageData");
