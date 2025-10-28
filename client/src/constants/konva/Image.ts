import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";
import { getCanvasCenter } from "@/utils/utils";

export class CImage extends Konva.Image {
    constructor(config: Konva.ImageConfig) {
        super(config);

        this._createImage();
    }

    private _createImage() {
        if (this.image()) return;

        const image = new Image();
        image.src = this.getAttr("imageData");

        image.onload = () => {
            this.image(image);
        };

        image.onerror = () => {
            this.destroy();
        };
    }

    static createFromURL(imageData: string, callback: (image: CImage) => void, onError = null) {
        const image = Konva.Util.createImageElement();
        image.onload = () => {
            const shape = new CImage({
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
}

CImage.prototype.className = Shape.Image;
_registerNode(CImage);
