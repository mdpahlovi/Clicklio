import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import { Util } from "konva/lib/Util";
import { getNumberOrAutoValidator, getNumberValidator, getStringValidator } from "konva/lib/Validators";
import { TextEditor } from "./TextEditor";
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
    _isEditing = false;

    constructor(config?: TextConfig) {
        super(config);

        for (let n = 0; n < attrChangeListLen; n++) {
            this.on(ATTR_CHANGE_LIST[n] + CHANGE_KONVA, this._setTextData);
        }

        this._setTextData();
    }

    _sceneFunc(context: Konva.Context) {
        const textArr = this.textArr,
            textArrLen = textArr.length;

        if (!this.text() || this._isEditing) {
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

    _showEditor() {
        this._isEditing = true;
        this._requestDraw();

        TextEditor.getInstance()._showEditor(this);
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
