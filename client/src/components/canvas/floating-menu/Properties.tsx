import { useEffect, useState } from "react";
import type { FloatingMenuItemProps } from "@/types";
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { Slider } from "@/components/ui/slider";
import { Tooltip } from "@/components/ui/tooltip";

export default function Properties({ currentObject, handleEdit, fields }: FloatingMenuItemProps) {
    const [cornerRadius, setCornerRadius] = useState(0);
    const [opacity, setOpacity] = useState(0);

    useEffect(() => {
        setCornerRadius(Number(currentObject.cornerRadius) || 0);
        setOpacity(Number(currentObject.opacity) || 0);
    }, [currentObject]);

    return (
        <NavigationMenuItem>
            <Tooltip content="Properties">
                <NavigationMenuTrigger>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" color="currentColor" fill="none">
                        <path
                            d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M8.5 10C7.67157 10 7 9.32843 7 8.5C7 7.67157 7.67157 7 8.5 7C9.32843 7 10 7.67157 10 8.5C10 9.32843 9.32843 10 8.5 10Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                        />
                        <path
                            d="M15.5 17C16.3284 17 17 16.3284 17 15.5C17 14.6716 16.3284 14 15.5 14C14.6716 14 14 14.6716 14 15.5C14 16.3284 14.6716 17 15.5 17Z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                        />
                        <path d="M10 8.5L17 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        <path d="M14 15.5L7 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                </NavigationMenuTrigger>
            </Tooltip>
            <NavigationMenuContent>
                <div className="w-48 grid gap-2">
                    {fields.has("cornerRadius") ? (
                        <div className="grid gap-1">
                            <div className="flex justify-between items-center">
                                <label className="text-xs">Corner Radius</label>
                                <label className="text-xs">{`${cornerRadius}px`}</label>
                            </div>
                            <Slider
                                min={0}
                                max={currentObject.maxCornerRadius ? Number(currentObject.maxCornerRadius) : 0}
                                step={1}
                                value={[cornerRadius]}
                                onValueChange={([value]) => {
                                    if (typeof value === "number") {
                                        setCornerRadius(value);
                                        handleEdit({ attr: "cornerRadius", value: String(value) });
                                    }
                                }}
                            />
                        </div>
                    ) : null}
                    {fields.has("opacity") ? (
                        <div className="grid gap-1">
                            <div className="flex justify-between items-center">
                                <label className="text-xs">Opacity</label>
                                <label className="text-xs">{`${opacity * 100}%`}</label>
                            </div>
                            <Slider
                                min={0}
                                max={1}
                                step={0.1}
                                value={[opacity]}
                                onValueChange={([value]) => {
                                    if (typeof value === "number") {
                                        setOpacity(value);
                                        handleEdit({ attr: "opacity", value: String(value) });
                                    }
                                }}
                            />
                        </div>
                    ) : null}
                </div>
            </NavigationMenuContent>
        </NavigationMenuItem>
    );
}
