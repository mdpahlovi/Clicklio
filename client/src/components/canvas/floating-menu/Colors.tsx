import type { FloatingMenuItemProps } from "@/types";
import StrokeWidth from "@/components/canvas/floating-menu/StrokeWidth";
import { ColorIcon, SquareIcon } from "@/components/icons";
import ColorPicker from "@/components/ui/color-picker";
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { defaultColors } from "@/constants";

type ColorProps = { name: "fill" | "stroke" } & FloatingMenuItemProps;

export default function Colors({ name, currentObject, handleEdit, fields }: ColorProps) {
    return (
        <NavigationMenuItem>
            <Tooltip content={name.charAt(0).toUpperCase() + name.slice(1)}>
                <NavigationMenuTrigger>{name === "fill" ? <ColorIcon /> : <SquareIcon />}</NavigationMenuTrigger>
            </Tooltip>
            <NavigationMenuContent>
                <div className="w-48 grid gap-2">
                    {name === "stroke" ? <StrokeWidth {...{ currentObject, handleEdit, fields }} /> : null}
                    {fields.has(name) ? (
                        <div className="grid gap-1">
                            <label className="text-xs">{name.charAt(0).toUpperCase() + name.slice(1)} Color</label>
                            <ColorPicker
                                defaultValue={currentObject[name]}
                                onChange={(color) => handleEdit({ attr: name, value: color })}
                                presetColors={currentObject.type !== "Freehand" ? defaultColors[name] : defaultColors.stroke}
                            />
                        </div>
                    ) : null}
                </div>
            </NavigationMenuContent>
        </NavigationMenuItem>
    );
}
