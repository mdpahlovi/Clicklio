import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { FloatingMenuSubItemProps } from "@/types";
import { useEffect, useState } from "react";

export default function StrokeWidth({ currentObject, handleEdit }: FloatingMenuSubItemProps) {
    const [value, setValue] = useState(0);

    useEffect(() => {
        if (currentObject) {
            setValue(Number(currentObject.strokeWidth) || 0);
        }
    }, [currentObject]);

    return (
        <>
            <div className="grid gap-1">
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <label className="text-xs">Stroke Width</label>
                    <label className="text-xs">{`${value}px`}</label>
                </div>
                <Slider
                    min={0}
                    max={20}
                    step={1}
                    value={[value]}
                    onValueChange={([value]) => {
                        if (typeof value === "number") {
                            setValue(value);
                            handleEdit({ attr: "strokeWidth", value: String(value) });
                        }
                    }}
                />
            </div>
            <div className="grid gap-1">
                <label className="text-xs">Stroke Style</label>
                <ToggleGroup
                    type="single"
                    variant="outline"
                    size="sm"
                    defaultValue={currentObject?.strokeStyle || ""}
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
