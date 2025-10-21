import Konva from "konva";
import { _registerNode } from "konva/lib/Global";
import type Quill from "quill";

export interface NoteConfig extends Konva.ShapeConfig {}

export class Note extends Konva.Shape<NoteConfig> {
    _nodeContainer: HTMLDivElement | null = null;
    _nodeElement: HTMLDivElement | null = null;
    _quillInstance: Quill | null = null;

    constructor(config?: NoteConfig) {
        super(config);

        this._createNote();
    }

    _sceneFunc(ctx: Konva.Context) {
        ctx.beginPath();
        ctx.rect(0, 0, this.width(), this.height());
        ctx.fillStrokeShape(this);
    }

    async _createNote() {
        if (this._nodeContainer) return;

        const { default: Quill } = await import("quill");
        await import("quill/dist/quill.snow.css");

        this._nodeContainer = document.createElement("div");
        this._nodeContainer.style.cssText = `
            position: absolute;
            display: none;
            z-index: 9999;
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
            font-family: "Poppins", sans-serif;
            font-size: 14px;
        `;

        this._nodeContainer.appendChild(this._nodeElement);
        document.body.appendChild(this._nodeContainer);

        this._quillInstance = new Quill(this._nodeElement, {
            theme: "snow",
            modules: {
                toolbar: {
                    container: [
                        ["bold", "italic", "underline", "strike"],
                        [{ list: "ordered" }, { list: "bullet" }],
                        [{ align: [] }],
                        [{ header: [1, 2, 3, false] }],
                        [{ color: [] }, { background: [] }],
                        ["clean"],
                    ],
                },
            },
            placeholder: "Type your note here...",
        });
    }

    _showNote() {
        if (!this._nodeContainer || !this._nodeElement || !this._quillInstance) return;

        const stage = this.getStage();
        if (!stage) return;

        this.hide();

        const pos = this.getAbsolutePosition();

        this._nodeContainer.style.display = "flex";
        this._nodeContainer.style.left = `${pos.x}px`;
        this._nodeContainer.style.top = `${pos.y - 52}px`;
        this._nodeContainer.style.width = `${this.width()}px`;
        this._nodeContainer.style.height = `${this.height() + 52}px`;
        this._nodeContainer.style.transform = `scale(${stage.scaleX()}, ${stage.scaleY()})`;

        this._nodeElement.style.backgroundColor = `${this.fill()}`;
        if (this.stroke()) this._nodeElement.style.border = `${this.strokeWidth()}px solid ${this.stroke() || "#000000"}`;
        this._nodeElement.style.borderRadius = `${this.getAttr("cornerRadius") || 0}px`;
        this._nodeElement.style.opacity = `${this.opacity()}`;

        this._quillInstance.focus();
    }

    _hideNote() {
        if (!this._nodeContainer) return;

        this.show();

        this._nodeContainer.style.display = "none";
    }

    destroy() {
        if (this._nodeContainer) {
            this._nodeContainer.remove();
        }

        this._nodeContainer = null;
        this._nodeElement = null;
        this._quillInstance = null;

        return super.destroy();
    }
}

Note.prototype.className = "Note";
_registerNode(Note);
