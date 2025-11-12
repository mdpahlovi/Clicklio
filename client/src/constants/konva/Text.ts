import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import { Util } from "konva/lib/Util";
import { getNumberOrAutoValidator, getNumberValidator, getStringValidator } from "konva/lib/Validators";
import type { GetSet } from "konva/lib/types";
import { Shape } from "@/constants/config";

export function stringToArray(string: string): Array<string> {
    return [...string].reduce((acc, char, index, array) => {
        if (/\p{Emoji}/u.test(char)) {
            const nextChar = array[index + 1];
            if (nextChar && /\p{Emoji_Modifier}|\u200D/u.test(nextChar)) {
                acc.push(char + nextChar);

                array[index + 1] = "";
            } else {
                acc.push(char);
            }
        } else if (/\p{Regional_Indicator}{2}/u.test(char + (array[index + 1] || ""))) {
            acc.push(char + array[index + 1]);
        } else if (index > 0 && /\p{Mn}|\p{Me}|\p{Mc}/u.test(char)) {
            acc[acc.length - 1] += char;
        } else if (char) {
            acc.push(char);
        }
        return acc;
    }, [] as Array<string>);
}

export type TextConfig = Konva.ShapeConfig & {
    text?: string;
    fontFamily?: string;
    fontSize?: number;
    fontStyle?: string;
    fontVariant?: string;
    align?: string;
    verticalAlign?: string;
    padding?: number;
    lineHeight?: number;
    wrap?: string;
};

const AUTO = "auto",
    CENTER = "center",
    CHANGE_KONVA = "Change.konva",
    CONTEXT_2D = "2d",
    DASH = "-",
    LEFT = "left",
    TEXT = "text",
    TOP = "top",
    BOTTOM = "bottom",
    MIDDLE = "middle",
    NORMAL = "normal",
    PX_SPACE = "px ",
    SPACE = " ",
    RIGHT = "right",
    WORD = "word",
    CHAR = "char",
    NONE = "none",
    ATTR_CHANGE_LIST = [
        "fontFamily",
        "fontSize",
        "fontStyle",
        "fontVariant",
        "padding",
        "align",
        "verticalAlign",
        "lineHeight",
        "text",
        "width",
        "height",
        "wrap",
    ],
    attrChangeListLen = ATTR_CHANGE_LIST.length;

function normalizeFontFamily(fontFamily: string) {
    return fontFamily
        .split(",")
        .map((family) => {
            family = family.trim();
            const hasSpace = family.indexOf(" ") >= 0;
            const hasQuotes = family.indexOf('"') >= 0 || family.indexOf("'") >= 0;
            if (hasSpace && !hasQuotes) {
                family = `"${family}"`;
            }
            return family;
        })
        .join(", ");
}

let dummyContext: CanvasRenderingContext2D | null = null;
function getDummyContext() {
    if (dummyContext) {
        return dummyContext;
    }
    dummyContext = Util.createCanvasElement().getContext(CONTEXT_2D) as CanvasRenderingContext2D;
    return dummyContext;
}

export class Text extends Konva.Shape<TextConfig> {
    textArr: Array<{ text: string; width: number; lastInParagraph: boolean }>;
    textWidth: number;
    textHeight: number;
    _textContainer: HTMLTextAreaElement | null = null;
    _boundHandleClick: ((e: MouseEvent) => void) | null = null;
    _boundHandleEscape: ((e: KeyboardEvent) => void) | null = null;
    _boundHandleInput: ((e: Event) => void) | null = null;

    constructor(config?: TextConfig) {
        super(config);

        for (let n = 0; n < attrChangeListLen; n++) {
            this.on(ATTR_CHANGE_LIST[n] + CHANGE_KONVA, this._setTextData);
        }

        this._setTextData();
        this._createEditor();
    }

    _sceneFunc(context: Konva.Context) {
        const textArr = this.textArr,
            textArrLen = textArr.length;

        if (!this.text()) {
            return;
        }

        const padding = this.padding(),
            fontSize = this.fontSize(),
            lineHeightPx = this.lineHeight() * fontSize,
            verticalAlign = this.verticalAlign(),
            align = this.align(),
            totalWidth = this.getWidth();

        let alignY = 0,
            n;

        let translateY = lineHeightPx / 2;
        let baseline = MIDDLE;
        if (!Konva.legacyTextRendering) {
            const metrics = this.measureSize("M");

            baseline = "alphabetic";
            const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
            const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;

            translateY = (ascent - descent) / 2 + lineHeightPx / 2;
        }

        context.setAttr("font", this._getContextFont());
        context.setAttr("textBaseline", baseline);
        context.setAttr("textAlign", LEFT);

        if (verticalAlign === MIDDLE) {
            alignY = (this.getHeight() - textArrLen * lineHeightPx - padding * 2) / 2;
        } else if (verticalAlign === BOTTOM) {
            alignY = this.getHeight() - textArrLen * lineHeightPx - padding * 2;
        }

        context.translate(padding, alignY + padding);

        for (n = 0; n < textArrLen; n++) {
            let lineTranslateX = 0;
            const lineTranslateY = 0;
            const obj = textArr[n],
                text = obj.text,
                width = obj.width;

            context.save();
            if (align === RIGHT) {
                lineTranslateX += totalWidth - width - padding * 2;
            } else if (align === CENTER) {
                lineTranslateX += (totalWidth - width - padding * 2) / 2;
            }

            context.fillStyle = this.stroke() || "#000000";
            context.fillText(text, lineTranslateX, translateY + lineTranslateY);

            context.restore();
            if (textArrLen > 1) {
                translateY += lineHeightPx;
            }
        }
    }
    _hitFunc(context: Konva.Context) {
        const width = this.getWidth(),
            height = this.getHeight();

        context.beginPath();
        context.rect(0, 0, width, height);
        context.closePath();
        context.fillStrokeShape(this);
    }
    setText(text: string) {
        const str = Util._isString(text) ? text : text === null || text === undefined ? "" : text + "";
        this._setAttr(TEXT, str);
        return this;
    }
    getWidth() {
        const isAuto = this.attrs.width === AUTO || this.attrs.width === undefined;
        return isAuto ? this.getTextWidth() + this.padding() * 2 : this.attrs.width;
    }
    getHeight() {
        const isAuto = this.attrs.height === AUTO || this.attrs.height === undefined;
        return isAuto ? this.fontSize() * this.textArr.length * this.lineHeight() + this.padding() * 2 : this.attrs.height;
    }
    getTextWidth() {
        return this.textWidth;
    }
    getTextHeight() {
        Util.warn(
            "text.getTextHeight() method is deprecated. Use text.height() - for full height and text.fontSize() - for one line height."
        );
        return this.textHeight;
    }
    measureSize(text: string) {
        const _context = getDummyContext(),
            fontSize = this.fontSize();

        _context.save();
        _context.font = this._getContextFont();

        const metrics = _context.measureText(text);
        _context.restore();

        const scaleFactor = fontSize / 100;

        return {
            actualBoundingBoxAscent: metrics.actualBoundingBoxAscent ?? 71.58203125 * scaleFactor,
            actualBoundingBoxDescent: metrics.actualBoundingBoxDescent ?? 0,
            actualBoundingBoxLeft: metrics.actualBoundingBoxLeft ?? -7.421875 * scaleFactor,
            actualBoundingBoxRight: metrics.actualBoundingBoxRight ?? 75.732421875 * scaleFactor,
            alphabeticBaseline: metrics.alphabeticBaseline ?? 0,
            emHeightAscent: metrics.emHeightAscent ?? 100 * scaleFactor,
            emHeightDescent: metrics.emHeightDescent ?? -20 * scaleFactor,
            fontBoundingBoxAscent: metrics.fontBoundingBoxAscent ?? 91 * scaleFactor,
            fontBoundingBoxDescent: metrics.fontBoundingBoxDescent ?? 21 * scaleFactor,
            hangingBaseline: metrics.hangingBaseline ?? 72.80000305175781 * scaleFactor,
            ideographicBaseline: metrics.ideographicBaseline ?? -21 * scaleFactor,
            width: metrics.width,
            height: fontSize,
        };
    }
    _getContextFont() {
        return (
            this.fontStyle() + SPACE + this.fontVariant() + SPACE + (this.fontSize() + PX_SPACE) + normalizeFontFamily(this.fontFamily())
        );
    }
    _addTextLine(line: string) {
        const width = this._getTextWidth(line);
        return this.textArr.push({
            text: line,
            width: width,
            lastInParagraph: false,
        });
    }
    _getTextWidth(text: string) {
        return getDummyContext().measureText(text).width;
    }
    _setTextData() {
        const lines = this.text().split("\n"),
            fontSize = +this.fontSize(),
            lineHeightPx = this.lineHeight() * fontSize,
            width = this.attrs.width,
            height = this.attrs.height,
            fixedWidth = width !== AUTO && width !== undefined,
            fixedHeight = height !== AUTO && height !== undefined,
            padding = this.padding(),
            maxWidth = width - padding * 2,
            maxHeightPx = height - padding * 2,
            wrap = this.wrap(),
            shouldWrap = wrap !== NONE,
            wrapAtWord = wrap !== CHAR && shouldWrap;

        let textWidth = 0,
            currentHeightPx = 0;

        this.textArr = [];
        getDummyContext().font = this._getContextFont();
        for (let i = 0, max = lines.length; i < max; ++i) {
            let line = lines[i];

            let lineWidth = this._getTextWidth(line);
            if (fixedWidth && lineWidth > maxWidth) {
                while (line.length > 0) {
                    let low = 0,
                        high = stringToArray(line).length,
                        match = "",
                        matchWidth = 0;
                    while (low < high) {
                        const mid = (low + high) >>> 1,
                            lineArray = stringToArray(line),
                            substr = lineArray.slice(0, mid + 1).join(""),
                            substrWidth = this._getTextWidth(substr);

                        if (substrWidth <= maxWidth) {
                            low = mid + 1;
                            match = substr;
                            matchWidth = substrWidth;
                        } else {
                            high = mid;
                        }
                    }
                    if (match) {
                        if (wrapAtWord) {
                            const lineArray = stringToArray(line);
                            const matchArray = stringToArray(match);
                            const nextChar = lineArray[matchArray.length];
                            const nextIsSpaceOrDash = nextChar === SPACE || nextChar === DASH;

                            let wrapIndex;
                            if (nextIsSpaceOrDash && matchWidth <= maxWidth) {
                                wrapIndex = matchArray.length;
                            } else {
                                const lastSpaceIndex = matchArray.lastIndexOf(SPACE);
                                const lastDashIndex = matchArray.lastIndexOf(DASH);
                                wrapIndex = Math.max(lastSpaceIndex, lastDashIndex) + 1;
                            }

                            if (wrapIndex > 0) {
                                low = wrapIndex;
                                match = lineArray.slice(0, low).join("");
                                matchWidth = this._getTextWidth(match);
                            }
                        }

                        match = match.trimRight();

                        this._addTextLine(match);
                        textWidth = Math.max(textWidth, matchWidth);
                        currentHeightPx += lineHeightPx;

                        const lineArray = stringToArray(line);
                        line = lineArray.slice(low).join("").trimLeft();

                        if (line.length > 0) {
                            lineWidth = this._getTextWidth(line);
                            if (lineWidth <= maxWidth) {
                                this._addTextLine(line);
                                currentHeightPx += lineHeightPx;
                                textWidth = Math.max(textWidth, lineWidth);
                                break;
                            }
                        }
                    } else {
                        break;
                    }
                }
            } else {
                this._addTextLine(line);
                currentHeightPx += lineHeightPx;
                textWidth = Math.max(textWidth, lineWidth);
            }

            if (this.textArr[this.textArr.length - 1]) {
                this.textArr[this.textArr.length - 1].lastInParagraph = true;
            }
            if (fixedHeight && currentHeightPx + lineHeightPx > maxHeightPx) {
                break;
            }
        }

        this.textHeight = fontSize;
        this.textWidth = textWidth;
    }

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

    declare fontFamily: GetSet<string, this>;
    declare fontSize: GetSet<number, this>;
    declare fontStyle: GetSet<string, this>;
    declare fontVariant: GetSet<string, this>;
    declare align: GetSet<string, this>;
    declare verticalAlign: GetSet<string, this>;
    declare padding: GetSet<number, this>;
    declare lineHeight: GetSet<number, this>;
    declare text: GetSet<string, this>;
    declare wrap: GetSet<string, this>;
}

Text.prototype.className = Shape.Text;
Text.prototype._attrsAffectingSize = ["text", "fontSize", "padding", "wrap", "lineHeight"];
_registerNode(Text);

Factory.overWriteSetter(Text, "width", getNumberOrAutoValidator());
Factory.overWriteSetter(Text, "height", getNumberOrAutoValidator());
Factory.addGetterSetter(Text, "fontFamily", "Poppins");
Factory.addGetterSetter(Text, "fontSize", 14, getNumberValidator());
Factory.addGetterSetter(Text, "fontStyle", NORMAL);
Factory.addGetterSetter(Text, "fontVariant", NORMAL);
Factory.addGetterSetter(Text, "padding", 0, getNumberValidator());
Factory.addGetterSetter(Text, "align", LEFT);
Factory.addGetterSetter(Text, "verticalAlign", TOP);
Factory.addGetterSetter(Text, "lineHeight", 1.25, getNumberValidator());
Factory.addGetterSetter(Text, "wrap", WORD);
Factory.addGetterSetter(Text, "text", "", getStringValidator());
