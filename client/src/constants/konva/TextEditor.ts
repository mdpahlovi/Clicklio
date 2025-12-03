import type { Text } from "./Text";

const alignMap: { [key in string]?: string } = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
};

const verticalAlignMap: { [key in string]?: string } = {
    top: "flex-start",
    middle: "center",
    bottom: "flex-end",
};

export class TextEditor {
    static instance: TextEditor | null = null;
    _textWrapper: HTMLDivElement | null = null;
    _textElement: HTMLDivElement | null = null;
    _shape: Text | null = null;
    _value: string | null = null;
    _boundHandleClick: ((e: MouseEvent) => void) | null = null;
    _boundHandleEscape: ((e: KeyboardEvent) => void) | null = null;
    _boundHandleInput: ((e: Event) => void) | null = null;

    constructor() {
        this._createEditor();
    }

    static getInstance(): TextEditor {
        if (!TextEditor.instance) {
            TextEditor.instance = new TextEditor();
        }
        return TextEditor.instance;
    }

    _createEditor() {
        this._textWrapper = document.createElement("div");
        this._textWrapper.style.position = "absolute";
        this._textWrapper.style.transformOrigin = "left top";
        this._textWrapper.style.display = "none";
        this._textWrapper.style.overflow = "hidden";
        this._textWrapper.style.pointerEvents = "none";

        this._textElement = document.createElement("div");
        this._textElement.contentEditable = "plaintext-only";
        this._textElement.style.outline = "none";
        this._textElement.style.overflow = "hidden";
        this._textElement.style.whiteSpace = "pre-wrap";
        this._textElement.style.pointerEvents = "auto";

        this._textWrapper.appendChild(this._textElement);
        document.body.appendChild(this._textWrapper);
    }

    _handleClick(e: MouseEvent) {
        if (!this._textWrapper) return;

        const target = e.target as Node;

        if (!this._textWrapper.contains(target)) {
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
        if (!this._textElement || !this._shape) return;

        this._shape.text(this._textElement.innerText);

        this._shape.getStage()?._fire("editor:input", { target: this._shape });
    }

    _showEditor(shape: Text) {
        if (!this._textWrapper || !this._textElement) return;

        if (this._shape && this._shape !== shape) {
            this._hideEditor("switch");
        }

        this._shape = shape;
        const stage = shape.getStage();
        if (!stage) return;

        const absPos = shape.getAbsolutePosition();
        const width = shape.attrs.width || "auto";
        const height = shape.attrs.height || "auto";

        this._textWrapper.style.display = "flex";
        this._textWrapper.style.justifyContent = alignMap[shape.align()] || "flex-start";
        this._textWrapper.style.alignItems = verticalAlignMap[shape.verticalAlign()] || "flex-start";
        this._textWrapper.style.left = `${absPos.x}px`;
        this._textWrapper.style.top = `${absPos.y}px`;
        Number.isFinite(width) ? (this._textWrapper.style.width = width + "px") : (this._textWrapper.style.width = "auto");
        Number.isFinite(height) ? (this._textWrapper.style.height = height + "px") : (this._textWrapper.style.height = "auto");
        this._textWrapper.style.transform = `scale(${stage.scaleX()}, ${stage.scaleY()})`;

        this._value = shape.text();
        this._textElement.innerText = this._value;

        this._textElement.style.padding = shape.padding() + "px";
        this._textElement.style.fontSize = shape.fontSize() + "px";
        this._textElement.style.lineHeight = shape.lineHeight().toString();
        this._textElement.style.fontFamily = shape.fontFamily();
        this._textElement.style.textAlign = shape.align();
        this._textElement.style.color = shape.stroke().toString() || "#000000";

        this._textElement.focus({ preventScroll: true });

        const range = document.createRange();
        range.selectNodeContents(this._textElement);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);

        this._addEventListeners();
    }

    _hideEditor(evt: "click" | "enter" | "esc" | "switch") {
        if (!this._textWrapper || !this._shape) return;

        this._shape._isEditing = false;
        this._shape._requestDraw();

        this._textWrapper.style.display = "none";
        if (evt === "esc") this._shape.text(this._value);

        this._removeEventListeners();

        this._shape.getStage()?._fire("editor:close", { evt, target: this._shape });

        this._shape = null;
        this._value = null;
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

        this._textElement?.addEventListener("input", this._boundHandleInput);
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

        if (this._boundHandleInput && this._textElement) {
            this._textElement.removeEventListener("input", this._boundHandleInput);
            this._boundHandleInput = null;
        }
    }
}
