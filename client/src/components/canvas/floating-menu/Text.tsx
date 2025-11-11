import { CheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import type { FloatingMenuItemProps } from "@/types";
import { MinusIcon, PlusIcon, TypographyIcon } from "@/components/icons";
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { fontFamilyOptions } from "@/constants";
import { useCanvas } from "@/contexts/CanvasContext";
import { cn } from "@/utils/utils";

export default function Text({ currentObject, handleEdit, fields }: FloatingMenuItemProps) {
    const [fontFamily, setFontFamily] = useState("");
    const [fontSize, setFontSize] = useState("");

    useEffect(() => {
        setFontFamily(currentObject.fontFamily ? currentObject.fontFamily : "");
        setFontSize(currentObject.fontSize ? currentObject.fontSize.split(".")[0] : "");
    }, [currentObject]);

    const debouncedEdit = useDebouncedCallback((value: string) => {
        handleEdit({ attr: "fontSize", value });
    }, 500);

    return (
        <>
            {fields.has("fontFamily") ? (
                <NavigationMenuItem>
                    <Tooltip content="Typography">
                        <NavigationMenuTrigger>
                            <TypographyIcon />
                        </NavigationMenuTrigger>
                    </Tooltip>
                    <NavigationMenuContent className="p-0">
                        {fontFamilyOptions.map((option) => {
                            const selected = fontFamily === option.value;

                            return (
                                <button
                                    key={option.value}
                                    onClick={() => {
                                        setFontFamily(option.value);
                                        handleEdit({ attr: "fontFamily", value: option.value });
                                    }}
                                    className={cn(
                                        "px-2 py-1.5 w-32 rounded text-xs text-left text-foreground flex items-center gap-2 cursor-pointer",
                                        selected ? "bg-primary" : "hover:bg-border/50 dark:hover:bg-border/75"
                                    )}
                                >
                                    {selected ? <CheckIcon className="size-3" /> : <div className="size-3" />}
                                    {option.label}
                                </button>
                            );
                        })}
                    </NavigationMenuContent>
                </NavigationMenuItem>
            ) : null}
            {fields.has("fontSize") ? (
                <Tooltip content="Font Size">
                    <Input
                        value={fontSize}
                        onValueChange={(value) => {
                            setFontSize(value);
                            if (Number.isInteger(Number(value))) {
                                debouncedEdit(value.toString());
                            }
                        }}
                    />
                </Tooltip>
            ) : null}
        </>
    );
}

type InputProps = {
    value: string;
    onValueChange: (value: string) => void;
};

function Input({ value, onValueChange }: InputProps) {
    const { isEditing } = useCanvas();

    return (
        <div className="relative bg-background text-foreground">
            <input
                type="number"
                value={value}
                onChange={(e) => onValueChange(e.target.value)}
                onFocus={() => (isEditing.current = true)}
                onBlur={() => (isEditing.current = false)}
                className={cn(
                    "w-14 pl-3 pr-7 py-2 focus:outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                )}
            />
            <div className="absolute h-full right-0 top-0 grid grid-rows-2 border-l divide-y">
                <button
                    className="px-0.5 cursor-pointer"
                    onClick={() => {
                        if (Number.isInteger(Number(value))) {
                            onValueChange((Number(value) + 1).toString());
                        }
                    }}
                >
                    <PlusIcon size={12} />
                </button>
                <button
                    className="px-0.5 cursor-pointer"
                    onClick={() => {
                        if (Number.isInteger(Number(value))) {
                            onValueChange((Number(value) - 1).toString());
                        }
                    }}
                >
                    <MinusIcon size={12} />
                </button>
            </div>
        </div>
    );
}
