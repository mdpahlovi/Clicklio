import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";

export class Text extends Konva.Text {
    _textContainer: HTMLTextAreaElement | null = null;
    _boundHandleClick: ((e: MouseEvent) => void) | null = null;
    _boundHandleEscape: ((e: KeyboardEvent) => void) | null = null;
    _boundHandleInput: ((e: Event) => void) | null = null;

    constructor(config?: Konva.TextConfig) {
        super(config);

        this._createEditor();
    }

    _fillFunc = (context: Konva.Context) => {
        context.fillStyle = this.stroke() || "#000000";
        context.fillText(this._partialText, this._partialTextX, this._partialTextY);
    };

    _strokeFunc = () => {};

    _createEditor() {
        if (this._textContainer) return;

        this._textContainer = document.createElement("textarea");
        this._textContainer.style.position = "absolute";
        this._textContainer.style.width = "auto";
        this._textContainer.style.height = "auto";
        this._textContainer.style.border = "none";
        this._textContainer.style.padding = "0px";
        this._textContainer.style.margin = "0px";
        this._textContainer.style.background = "none";
        this._textContainer.style.outline = "none";
        this._textContainer.style.resize = "none";
        this._textContainer.style.transformOrigin = "left top";
        this._textContainer.style.overflow = "hidden";
        this._textContainer.style.whiteSpace = "pre-wrap";

        document.body.appendChild(this._textContainer);
    }

    _handleClick(e: MouseEvent) {
        if (!this._textContainer) return;

        const target = e.target as Node;

        if (!this._textContainer.contains(target)) {
            this._hideEditor("click");
        }
    }

    _handleEscape(e: KeyboardEvent) {
        if (e.key === "Escape" || e.key === "Esc") {
            e.preventDefault();
            this._hideEditor("esc");
        } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            this._hideEditor("enter");
        }
    }

    _handleInput() {
        if (!this._textContainer) return;

        this.text(this._textContainer.value);

        this._textContainer.style.width = this.width() + "px";
        this._textContainer.style.height = "auto";
        this._textContainer.style.height = this._textContainer.scrollHeight + "px";

        this.getStage()?._fire("editor:input", { target: this });
    }

    _showEditor() {
        if (!this._textContainer) return;

        const stage = this.getStage();
        if (!stage) return;

        this.hide();

        const absPos = this.getAbsolutePosition();

        this._textContainer.value = this.text();

        this._textContainer.style.display = "block";
        this._textContainer.style.left = `${absPos.x}px`;
        this._textContainer.style.top = `${absPos.y}px`;
        this._textContainer.style.width = this.width() + "px";
        this._textContainer.style.height = this.height() + "px";
        this._textContainer.style.padding = this.padding() + "px";
        this._textContainer.style.transform = `scale(${stage.scaleX()}, ${stage.scaleY()})`;

        this._textContainer.style.fontSize = this.fontSize() + "px";
        this._textContainer.style.lineHeight = this.lineHeight().toString();
        this._textContainer.style.fontFamily = this.fontFamily();
        this._textContainer.style.textAlign = this.align();
        this._textContainer.style.color = this.stroke().toString() || "#000000";

        this._textContainer.focus({ preventScroll: true });

        this._addEventListeners();
    }

    _hideEditor(key: "click" | "enter" | "esc") {
        if (!this._textContainer) return;

        this.show();
        this._textContainer.style.display = "none";

        this._removeEventListeners();

        this.getStage()?._fire("editor:close", { key, target: this });
    }

    _addEventListeners() {
        this._removeEventListeners();

        this._boundHandleClick = this._handleClick.bind(this);
        this._boundHandleEscape = this._handleEscape.bind(this);
        this._boundHandleInput = this._handleInput.bind(this);

        setTimeout(() => {
            document.addEventListener("mousedown", this._boundHandleClick!);
            document.addEventListener("keydown", this._boundHandleEscape!);
        }, 100);

        this._textContainer?.addEventListener("input", this._boundHandleInput);
    }

    _removeEventListeners() {
        if (this._boundHandleClick) {
            document.removeEventListener("mousedown", this._boundHandleClick);
            this._boundHandleClick = null;
        }

        if (this._boundHandleEscape) {
            document.removeEventListener("keydown", this._boundHandleEscape);
            this._boundHandleEscape = null;
        }

        if (this._boundHandleInput && this._textContainer) {
            this._textContainer.removeEventListener("input", this._boundHandleInput);
            this._boundHandleInput = null;
        }
    }

    toObject() {
        const object = super.toObject();

        delete object.attrs.visible;
        return object;
    }

    destroy() {
        this._removeEventListeners();

        if (this._textContainer) {
            this._textContainer.remove();
            this._textContainer = null;
        }

        return super.destroy();
    }
}

Text.prototype.className = Shape.Text;
_registerNode(Text);
