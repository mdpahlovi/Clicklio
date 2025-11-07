import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type Quill from "quill";
import type { Op } from "quill";
import { Shape } from "@/constants/config";

export interface NoteConfig extends Konva.ShapeConfig {
    text?: Array<Op>;
}

export class Note extends Konva.Shape<NoteConfig> {
    _nodeElement: HTMLDivElement | null = null;
    _quillInstance: Quill | null = null;
    _boundHandleClick: ((e: MouseEvent) => void) | null = null;
    _boundHandleEscape: ((e: KeyboardEvent) => void) | null = null;
    _boundHandleInput: (() => void) | null = null;
    _debounceTimer: NodeJS.Timeout | null = null;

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
        if (this._nodeElement) return;

        const { default: Quill } = await import("quill");

        this._nodeElement = document.createElement("div");
        this._nodeElement.style.position = "absolute";
        this._nodeElement.style.display = "none";
        this._nodeElement.style.transformOrigin = "left top";

        document.body.appendChild(this._nodeElement);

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
        if (!this._nodeElement || !this._quillInstance) return;

        const module = this._quillInstance.getModule("toolbar");
        const target = e.target as Node;

        if (!this._nodeElement.contains(target) && !(module as any)?.container.contains(target)) {
            this._hideEditor("click");
        }
    };

    _handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape" || e.key === "Esc") {
            this._hideEditor("esc");
        }
    };

    _renderNote() {
        if (!this._nodeElement || !this._quillInstance) return;

        this._quillInstance.setContents(this.getAttr("text") || []);
    }

    _insertText() {
        if (!this._nodeElement || !this._quillInstance) return;

        this.setAttrs({
            text: this._quillInstance.getContents().ops,
        });

        this.getStage()?._fire("editor:input", { target: this });
    }

    _handleInput() {
        if (!this._nodeElement || !this._quillInstance) return;

        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
        }

        this._debounceTimer = setTimeout(() => {
            this._insertText();
            this._debounceTimer = null;
        }, 500);
    }

    _showEditor() {
        if (!this._nodeElement || !this._quillInstance) return;

        const stage = this.getStage();
        if (!stage) return;

        this._quillInstance.setContents(this.getAttr("text") || []);

        this.hide();

        const cltRect = this.getClientRect({ skipShadow: true });
        const module = this._quillInstance.getModule("toolbar");

        const moduleX = Number(cltRect.x || 0) + Number(cltRect.width || 0) / 2;
        const moduleY = Number(cltRect.y || 0) - 36 - 16 - 4 * stage.scaleX();

        (module as any).container.style.display = "flex";
        (module as any).container.style.left = `${Math.max(317, Math.min(moduleX, window.innerWidth - 317))}px`;
        (module as any).container.style.top = `${Math.max(16, moduleY)}px`;
        (module as any).container.style.transform = `translateX(-50%)`;

        this._nodeElement.style.display = "block";
        this._nodeElement.style.left = `${cltRect.x}px`;
        this._nodeElement.style.top = `${cltRect.y}px`;
        this._nodeElement.style.width = `${this.width()}px`;
        this._nodeElement.style.height = `${this.height()}px`;
        this._nodeElement.style.transform = `scale(${stage.scaleX()}, ${stage.scaleY()})`;
        this._nodeElement.style.backgroundColor = `${this.fill()}`;
        this._nodeElement.style.boxShadow = `rgba(0, 0, 0, 0.15) 0px 1px 4px`;
        this._nodeElement.style.borderRadius = `${this.getAttr("cornerRadius") || 0}px`;
        this._nodeElement.style.opacity = `${this.opacity()}`;

        this._quillInstance.focus();

        this._addEventListeners();
    }

    _hideEditor(key: "click" | "esc") {
        if (!this._nodeElement) return;

        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
            this._debounceTimer = null;
        }

        this._insertText();
        this._renderNote();

        this.show();

        const module = this._quillInstance?.getModule("toolbar");
        (module as any).container.style.display = "none";
        this._nodeElement.style.display = "none";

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

        this._quillInstance?.on("text-change", (_, __, source) => {
            if (source === "user") {
                this._handleInput();
            }
        });
    }

    _removeEventListeners() {
        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
            this._debounceTimer = null;
        }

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
        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
            this._debounceTimer = null;
        }

        this._removeEventListeners();

        if (this._nodeElement) {
            this._nodeElement.remove();

            this._nodeElement = null;
            this._quillInstance = null;
        }

        return super.destroy();
    }
}

Note.prototype.className = Shape.Note;
_registerNode(Note);
