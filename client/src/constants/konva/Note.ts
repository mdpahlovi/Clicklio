import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type Quill from "quill";
import type { Op } from "quill";

export interface NoteConfig extends Konva.ShapeConfig {
    events?: Array<Op>;
}

export class Note extends Konva.Shape<NoteConfig> {
    _nodeContainer: HTMLDivElement | null = null;
    _nodeElement: HTMLDivElement | null = null;
    _quillInstance: Quill | null = null;
    _boundHandleClick: ((e: MouseEvent) => void) | null = null;
    _boundHandleEscape: ((e: KeyboardEvent) => void) | null = null;
    _boundHandleInput: (() => void) | null = null;

    constructor(config?: NoteConfig) {
        super(config);

        this._createNote();
    }

    _sceneFunc(ctx: Konva.Context) {
        const cornerRadius = this.getAttr("cornerRadius") || 0;

        ctx.beginPath();
        ctx.roundRect(0, 0, this.width(), this.height(), cornerRadius);
        ctx.fillStrokeShape(this);
    }

    async _createNote() {
        if (this._nodeContainer) return;

        const { default: Quill } = await import("quill");

        this._nodeContainer = document.createElement("div");
        this._nodeContainer.style.cssText = `
            position: absolute;
            display: none;
            transform-origin: left top;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
        `;

        this._nodeElement = document.createElement("div");
        this._nodeElement.id = `element-${this.id()}`;
        this._nodeElement.style.cssText = `
            flex: 1;
            width: 100%;
            height: 100%;
            overflow: auto;
        `;

        this._nodeContainer.appendChild(this._nodeElement);
        document.body.appendChild(this._nodeContainer);

        this._quillInstance = new Quill(this._nodeElement, {
            theme: "snow",
            modules: {
                toolbar: [
                    ["bold", "italic", "underline", "strike"],
                    [{ header: [1, 2, 3, false] }],
                    [{ list: "ordered" }, { list: "bullet" }],
                    [{ align: [] }],
                    ["blockquote", "code-block"],
                    [{ color: [] }, { background: [] }],
                    ["link", "formula"],
                    ["clean"],
                ],
            },
            placeholder: "Type your note here...",
        });
    }

    _handleClick = (e: MouseEvent) => {
        if (!this._nodeContainer) return;

        const target = e.target as Node;

        if (!this._nodeContainer.contains(target)) {
            this._hideEditor("click");
        }
    };

    _handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape" || e.key === "Esc") {
            this._hideEditor("esc");
        }
    };

    _handleInput() {
        if (!this._nodeContainer) return;

        this.setAttrs({
            events: this._quillInstance?.getContents().ops || [],
        });

        this.getStage()?._fire("editor:input", { target: this });
    }

    _showEditor() {
        if (!this._nodeContainer || !this._nodeElement || !this._quillInstance) return;

        const stage = this.getStage();
        if (!stage) return;

        this.hide();

        const absPos = this.getAbsolutePosition();

        const events = this.getAttr("events");
        if (events) {
            this._quillInstance.setContents(events);
        }

        this._nodeContainer.style.display = "flex";
        this._nodeContainer.style.left = `${absPos.x - this.strokeWidth() / 2}px`;
        this._nodeContainer.style.top = `${absPos.y - this.strokeWidth() / 2 - 52 * stage.scaleX()}px`;
        this._nodeContainer.style.width = `${this.width() + this.strokeWidth()}px`;
        this._nodeContainer.style.height = `${this.height() + this.strokeWidth() + 52}px`;
        this._nodeContainer.style.transform = `scale(${stage.scaleX()}, ${stage.scaleY()})`;

        this._nodeElement.style.backgroundColor = `${this.fill()}`;
        if (this.stroke()) this._nodeElement.style.border = `${this.strokeWidth()}px solid ${this.stroke() || "#000000"}`;
        this._nodeElement.style.borderRadius = `${this.getAttr("cornerRadius") || 0}px`;
        this._nodeElement.style.opacity = `${this.opacity()}`;

        this._quillInstance.focus();

        this._addEventListeners();
    }

    _hideEditor(key: "click" | "esc") {
        if (!this._nodeContainer) return;

        this.show();
        this._nodeContainer.style.display = "none";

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

        this._quillInstance?.on("text-change", this._boundHandleInput);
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

        if (this._boundHandleInput) {
            this._quillInstance?.off("text-change", this._boundHandleInput);
            this._boundHandleInput = null;
            this._quillInstance?.setContents([]);
        }
    }

    destroy() {
        this._removeEventListeners();

        if (this._nodeContainer) {
            this._nodeContainer.remove();

            this._nodeContainer = null;
            this._nodeElement = null;
            this._quillInstance = null;
        }

        return super.destroy();
    }
}

Note.prototype.className = "Note";
_registerNode(Note);
