import StrokeWidth from "@/components/canvas/floating-menu/StrokeWidth";
import { ColorIcon, SquareIcon } from "@/components/icons";
import ColorPicker from "@/components/ui/color-picker";
import { defaultColors } from "@/constants";
import type { FloatingMenuItemProps } from "@/types";
import { Dropdown, IconButton, Menu, MenuButton, Stack, Tooltip, Typography } from "@mui/joy";

type ColorProps = { name: "fill" | "stroke" } & FloatingMenuItemProps;

export default function Colors({ name, open, onOpenChange, currentObject, handleEdit }: ColorProps) {
    return (
        <Dropdown open={open} onOpenChange={onOpenChange}>
            <Tooltip title={name.charAt(0).toUpperCase() + name.slice(1)}>
                <MenuButton slots={{ root: IconButton }}>
                    {name === "fill" ? (
                        <ColorIcon color={currentObject?.fill || "#000000"} />
                    ) : (
                        <SquareIcon color={currentObject?.stroke || "#000000"} />
                    )}
                </MenuButton>
            </Tooltip>
            <Menu placement="bottom" sx={{ p: 1.5, m: "4px 0 !important", width: 188, gap: 1 }}>
                {name === "stroke" ? <StrokeWidth {...{ currentObject, handleEdit }} /> : null}
                <Stack gap={0.25}>
                    <Typography fontSize={12}>{name.charAt(0).toUpperCase() + name.slice(1)} Color</Typography>
                    <ColorPicker
                        defaultValue={currentObject[name]}
                        onChange={(color) => handleEdit({ attr: name, value: color })}
                        presetColors={["Freehand", "Text"].includes(currentObject.type) ? defaultColors.stroke : defaultColors[name]}
                    />
                </Stack>
            </Menu>
        </Dropdown>
    );
}
