import { ParagraphIcon } from "@/components/icons";
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { fontFamilyOptions } from "@/constants";
import type { FloatingMenuItemProps } from "@/types";
import { Input, styled } from "@mui/joy";
import { useDebouncedCallback } from "use-debounce";

export default function Text({ currentObject, handleEdit }: FloatingMenuItemProps) {
    const debouncedUpdate = useDebouncedCallback((attr: "fontSize", value: string) => {
        handleEdit({ attr, value });
    }, 500);

    return (
        <NavigationMenuItem>
            <Tooltip content="Text">
                <NavigationMenuTrigger>
                    <ParagraphIcon />
                </NavigationMenuTrigger>
            </Tooltip>
            <NavigationMenuContent>
                <Select
                    defaultValue={currentObject?.fontFamily ? currentObject?.fontFamily : ""}
                    onChange={(e) => handleEdit({ attr: "fontFamily", value: e.target.value })}
                >
                    {fontFamilyOptions.map((option) => (
                        <Option key={option.value} value={option.value} style={{ fontFamily: "Poppins" }}>
                            {option.label}
                        </Option>
                    ))}
                </Select>
                <Input
                    defaultValue={currentObject?.fontSize ? Number(currentObject?.fontSize) : 0}
                    onChange={(e) => debouncedUpdate("fontSize", e.target.value)}
                />
            </NavigationMenuContent>
        </NavigationMenuItem>
    );
}

const Select = styled("select")(({ theme: { palette, fontFamily, fontSize, lineHeight, shadow } }) => ({
    width: "100%",
    height: 36,
    border: "1px solid",
    paddingInline: 8,
    borderRadius: 8,
    backgroundColor: palette.background.surface,
    borderColor: palette.neutral.outlinedBorder,
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
    color: palette.neutral.outlinedColor,
    boxShadow: shadow.xs,
    ":focus": { borderColor: palette.focusVisible },
}));

const Option = styled("option")(({ theme: { fontFamily, fontSize, lineHeight } }) => ({
    fontFamily: fontFamily.body,
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
}));
