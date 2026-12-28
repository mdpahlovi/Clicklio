import Konva from "konva";
import { Factory } from "konva/lib/Factory";
import { _registerNode } from "konva/lib/Global";
import { Util, getDummyContext } from "konva/lib/Util";
import { getNumberOrAutoValidator, getNumberValidator, getStringValidator } from "konva/lib/Validators";
import { TextEditor } from "./TextEditor";
import type { GetSet } from "konva/lib/types";
import { Shape } from "@/constants/config";

const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

export function stringToArray(string: string): Array<string> {
    if (!segmenter) {
        return string.match(/\p{RI}\p{RI}|\P{M}(?:\p{M}|\p{Emoji_Modifier}|\uFE0F|\u200D\P{M})*|\p{M}+/gu) || [];
    }
    return Array.from(segmenter.segment(string), (s) => s.segment);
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
    DASH = "-",
    SOFT_HYPHEN = "\u00AD",
    ZERO_WIDTH_SPACE = "\u200B",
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
    CJK = /[\p{Script=Han}\u3000-\u30FF\uFF00-\uFF9F]/u,
    NO_LINE_START = /[\p{Pe}\p{Pf}\p{Pd}、。，．！？：；…・,.!?:;々〻ゝゞヽヾ〃｡､･％]/u,
    NO_LINE_END = /[\p{Ps}\p{Pi}]/u,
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
    ];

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

export class Text extends Konva.Shape<TextConfig> {
    textArr: Array<{ text: string; width: number; lastInParagraph: boolean }> = [];
    textWidth = 0;
    textHeight = 0;
    _isEditing = false;

    constructor(config?: TextConfig) {
        super(config);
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
            align = this.align(),
            totalWidth = this.getWidth();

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

        context.translate(padding, this._getTextTop());

        for (let n = 0; n < textArrLen; n++) {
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
    _getTextTop() {
        const padding = this.padding(),
            free = this.getHeight() - this.textArr.length * this.lineHeight() * this.fontSize() - padding * 2,
            verticalAlign = this.verticalAlign();

        if (verticalAlign === MIDDLE) return padding + free / 2;
        if (verticalAlign === BOTTOM) return padding + free;
        return padding;
    }
    _getSelfRectForDrawing() {
        const rect = this.getSelfRect(),
            fontSize = this.fontSize(),
            padding = this.padding(),
            lineHeightPx = this.lineHeight() * fontSize,
            available = this.getWidth() - padding * 2,
            align = this.align(),
            blockHeight = this.textArr.length * lineHeightPx,
            top = this._getTextTop();
        let left = rect.x,
            right = rect.x + rect.width;

        for (const { width } of this.textArr) {
            const x = padding + (align === RIGHT ? available - width : align === CENTER ? (available - width) / 2 : 0);
            left = Math.min(left, x);
            right = Math.max(right, x + width);
        }

        const y = Math.min(rect.y, top);
        return {
            x: left - fontSize,
            y: y - fontSize,
            width: right - left + fontSize * 2,
            height: Math.max(rect.y + rect.height, top + blockHeight) - y + fontSize * 2,
        };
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
            "text.getTextHeight() method is deprecated. Use text.height() - for full height and text.fontSize() - for one line height.",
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
    _addTextLine(line: string, measuredWidth?: number) {
        return this.textArr.push({
            text: line,
            width: measuredWidth ?? this._getTextWidth(line),
            lastInParagraph: false,
        });
    }
    _getTextWidth(text: string) {
        return getDummyContext().measureText(text).width;
    }
    _setTextData() {
        const lines = this.text().split(/\r?\n/),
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

        let currentHeightPx = 0;

        this.textArr = [];
        const dummyContext = getDummyContext();
        dummyContext.font = this._getContextFont();
        dummyContext.fontKerning = "auto";

        for (let i = 0, max = lines.length; i < max; ++i) {
            const line = lines[i];
            const lineWidth = this._getTextWidth(line);

            if (fixedWidth && lineWidth > maxWidth) {
                const graphemes = stringToArray(line);
                const length = graphemes.length;
                let start = 0;

                const text = (end: number) => graphemes.slice(start, end).join("");

                const isBreak = (idx: number) =>
                    graphemes[idx] === SPACE ||
                    graphemes[idx + 1] === SPACE ||
                    graphemes[idx] === SOFT_HYPHEN ||
                    graphemes[idx] === ZERO_WIDTH_SPACE ||
                    (graphemes[idx] === DASH && graphemes[idx + 1] !== DASH) ||
                    ((CJK.test(graphemes[idx]) || CJK.test(graphemes[idx + 1])) &&
                        !NO_LINE_START.test(graphemes[idx + 1]) &&
                        !NO_LINE_END.test(graphemes[idx]));

                const perLine = Math.max(1, Math.ceil((length * maxWidth) / lineWidth));

                while (start < length) {
                    const fits = (end: number) => this._getTextWidth(text(end)) <= maxWidth;

                    let low = start,
                        high = Math.min(length, start + perLine);

                    while (fits(high)) {
                        low = high;
                        if (high === length) {
                            break;
                        }
                        high = Math.min(length, high + (high - start));
                    }

                    while (high - low > 1) {
                        const mid = (low + high) >>> 1;
                        if (fits(mid)) {
                            low = mid;
                        } else {
                            high = mid;
                        }
                    }

                    if (low === start) {
                        break;
                    }

                    if (low === length) {
                        this._addTextLine(text(length));
                        currentHeightPx += lineHeightPx;
                        break;
                    }

                    let hyphenated = false;
                    if (wrapAtWord) {
                        const hyphenFits = (idx: number) => this._getTextWidth(text(idx) + DASH) <= maxWidth;

                        let wrapIndex = low - 1;
                        while (
                            wrapIndex >= start &&
                            !(isBreak(wrapIndex) && (graphemes[wrapIndex] !== SOFT_HYPHEN || hyphenFits(wrapIndex)))
                        ) {
                            wrapIndex--;
                        }
                        if (wrapIndex >= start) {
                            low = wrapIndex + 1;
                            hyphenated = graphemes[wrapIndex] === SOFT_HYPHEN;
                        }
                    }

                    this._addTextLine(hyphenated ? text(low - 1) + DASH : text(low).trimEnd());
                    currentHeightPx += lineHeightPx;

                    if (!shouldWrap || (fixedHeight && currentHeightPx + lineHeightPx > maxHeightPx)) {
                        break;
                    }

                    start = low;
                    while (start < length && !graphemes[start].trim()) {
                        start++;
                    }
                }
            } else {
                this._addTextLine(line, lineWidth);
                currentHeightPx += lineHeightPx;
            }

            if (this.textArr[this.textArr.length - 1]) {
                this.textArr[this.textArr.length - 1].lastInParagraph = true;
            }
            if (fixedHeight && currentHeightPx + lineHeightPx > maxHeightPx) {
                break;
            }
        }

        this.textHeight = fontSize;
        this.textWidth = this.textArr.reduce((maxW, line) => Math.max(maxW, line.width), 0);
    }

    showEditor() {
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
    declare width: GetSet<number, this, number | "auto" | null | undefined>;
    declare height: GetSet<number, this, number | "auto" | null | undefined>;
}

Text.prototype.className = Shape.Text;
Text.prototype._attrsAffectingSize = ATTR_CHANGE_LIST.filter((attr) => attr !== "width" && attr !== "height");
_registerNode(Text, true);

Text.prototype.on(ATTR_CHANGE_LIST.map((attr) => attr + CHANGE_KONVA).join(" "), function (this: Text) {
    this._setTextData();
});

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
