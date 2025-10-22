import { useEffect, useState } from "react";
import type { FloatingMenuSubItemProps } from "@/types";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default function StrokeWidth({ currentObject, handleEdit }: FloatingMenuSubItemProps) {
    const [strokeWidth, setStrokeWidth] = useState(0);

    useEffect(() => {
        setStrokeWidth(Number(currentObject.strokeWidth) || 0);
    }, [currentObject]);

    const isNote = currentObject.type === "Note";

    return (
        <>
            <div className="grid gap-1">
                <div className="flex justify-between">
                    <label className="text-xs">Stroke Width</label>
                    <label className="text-xs">{`${strokeWidth}px`}</label>
                </div>
                <Slider
                    min={0}
                    max={isNote ? 4 : 20}
                    step={1}
                    value={[strokeWidth]}
                    onValueChange={([value]) => {
                        if (typeof value === "number") {
                            setStrokeWidth(value);
                            handleEdit({ attr: "strokeWidth", value: String(value) });
                        }
                    }}
                />
            </div>
            <div className={`${isNote ? "hidden" : "grid gap-1"}`}>
                <label className="text-xs">Stroke Style</label>
                <ToggleGroup
                    type="single"
                    variant="outline"
                    size="sm"
                    defaultValue={currentObject.strokeStyle || ""}
                    onValueChange={(value) => {
                        if (typeof value === "string") {
                            handleEdit({ attr: "strokeStyle", value });
                        }
                    }}
                >
                    <ToggleGroupItem value="solid">Solid</ToggleGroupItem>
                    <ToggleGroupItem value="dashed">Dashed</ToggleGroupItem>
                    <ToggleGroupItem value="dotted">Dotted</ToggleGroupItem>
                </ToggleGroup>
            </div>
        </>
    );
}
