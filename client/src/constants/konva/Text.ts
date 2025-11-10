import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import { Shape } from "@/constants/config";

export class Text extends Konva.Text {
    _textContainer: HTMLDivElement | null = null;
    _boundHandleClick: ((e: MouseEvent) => void) | null = null;
    _boundHandleEscape: ((e: KeyboardEvent) => void) | null = null;
    _boundHandleInput: ((e: Event) => void) | null = null;
    _boundHandlePaste: ((e: ClipboardEvent) => void) | null = null;

    constructor(config?: Konva.TextConfig) {
        super(config);

        this._createEditor();
    }

    _createEditor() {
        if (this._textContainer) return;

        this._textContainer = document.createElement("div");
        this._textContainer.contentEditable = "true";
        this._textContainer.style.position = "absolute";
        this._textContainer.style.width = "auto";
        this._textContainer.style.height = "auto";
        this._textContainer.style.border = "none";
        this._textContainer.style.padding = "0px";
        this._textContainer.style.margin = "0px";
        this._textContainer.style.background = "none";
        this._textContainer.style.outline = "none";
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

        this.text(this._textContainer.innerText);

        this.getStage()?._fire("editor:input", { target: this });
    }

    _handlePaste(e: ClipboardEvent) {
        if (!this._textContainer) return;

        e.preventDefault();

        const text = e.clipboardData?.getData("text/plain");

        if (text) {
            document.execCommand("insertText", false, text);
        }
    }

    _showEditor() {
        if (!this._textContainer) return;

        const stage = this.getStage();
        if (!stage) return;

        this.hide();

        const absPos = this.getAbsolutePosition();
        const maxWidth = this.getAttrs().width || 0;

        this._textContainer.innerText = this.text();

        this._textContainer.style.display = "block";
        this._textContainer.style.left = `${absPos.x}px`;
        this._textContainer.style.top = `${absPos.y}px`;
        if (maxWidth) this._textContainer.style.maxWidth = maxWidth + "px";
        this._textContainer.style.padding = this.padding() + "px";
        this._textContainer.style.transform = `scale(${stage.scaleX()}, ${stage.scaleY()})`;

        this._textContainer.style.fontSize = this.fontSize() + "px";
        this._textContainer.style.lineHeight = this.lineHeight().toString();
        this._textContainer.style.fontFamily = this.fontFamily();
        this._textContainer.style.textAlign = this.align();
        this._textContainer.style.color = this.fill().toString();

        this._textContainer.focus({ preventScroll: true });

        const range = document.createRange();
        range.selectNodeContents(this._textContainer);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);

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
        this._boundHandlePaste = this._handlePaste.bind(this);

        setTimeout(() => {
            document.addEventListener("mousedown", this._boundHandleClick!);
            document.addEventListener("keydown", this._boundHandleEscape!);
        }, 100);

        this._textContainer?.addEventListener("input", this._boundHandleInput);
        this._textContainer?.addEventListener("paste", this._boundHandlePaste);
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

        if (this._boundHandlePaste && this._textContainer) {
            this._textContainer.removeEventListener("paste", this._boundHandlePaste);
            this._boundHandlePaste = null;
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
