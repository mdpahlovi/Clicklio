import { MinusIcon, PlusIcon, TypographyIcon } from "@/components/icons";
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { fontFamilyOptions } from "@/constants";
import type { FloatingMenuItemProps } from "@/types";
import { cn } from "@/utils/utils";
import { CheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useDebouncedCallback } from "use-debounce";

export default function Text({ currentObject, handleEdit }: FloatingMenuItemProps) {
    const [fontFamily, setFontFamily] = useState("");
    const [fontSize, setFontSize] = useState(0);

    useEffect(() => {
        setFontFamily(currentObject?.fontFamily ? currentObject?.fontFamily : "");
        setFontSize(currentObject?.fontSize ? Number(currentObject?.fontSize) : 0);
    }, [currentObject]);

    const debouncedEdit = useDebouncedCallback((value: string) => {
        handleEdit({ attr: "fontSize", value });
    }, 500);

    return (
        <>
            <NavigationMenuItem>
                <Tooltip content="Typography">
                    <NavigationMenuTrigger>
                        <TypographyIcon />
                    </NavigationMenuTrigger>
                </Tooltip>
                <NavigationMenuContent>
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
                                    "px-2 py-1 w-32 rounded text-xs text-left flex items-center gap-2",
                                    selected ? "bg-primary text-primary-foreground" : "hover:bg-border/50 dark:hover:bg-border/75",
                                )}
                            >
                                {selected ? <CheckIcon className="size-3" /> : <div className="size-3" />}
                                {option.label}
                            </button>
                        );
                    })}
                </NavigationMenuContent>
            </NavigationMenuItem>
            <Tooltip content="Font Size">
                <Input
                    value={fontSize}
                    onValueChange={(value) => {
                        setFontSize(value);
                        debouncedEdit(value.toString());
                    }}
                />
            </Tooltip>
        </>
    );
}

type InputProps = {
    value: number;
    onValueChange: (value: number) => void;
};

function Input({ value, onValueChange }: InputProps) {
    return (
        <div className="relative bg-background text-foreground">
            <input
                type="number"
                value={value}
                onChange={(e) => {
                    const numValue = Number(e.target.value);
                    if (!isNaN(numValue)) {
                        onValueChange(numValue);
                    }
                }}
                className={cn(
                    "w-14 pl-3 pr-7 py-2 focus:outline-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
                )}
            />
            <div className="absolute h-full right-0 top-0 grid grid-rows-2 border-l divide-y">
                <button className="px-0.5" onClick={() => onValueChange(Number(value) + 1)}>
                    <PlusIcon size={12} />
                </button>
                <button className="px-0.5" onClick={() => onValueChange(Math.max(Number(value) - 1, 1))}>
                    <MinusIcon size={12} />
                </button>
            </div>
        </div>
    );
}
