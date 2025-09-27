import type { FloatingMenuSubItemProps } from "@/types";
import { Button, Slider, Stack, ToggleButtonGroup, Typography } from "@mui/joy";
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
            <Stack gap={0.25}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography fontSize={12}>Stroke Width</Typography>
                    <Typography fontSize={12}>{`${value}px`}</Typography>
                </div>
                <Slider
                    min={0}
                    max={20}
                    step={1}
                    value={value}
                    onChange={(_, value) => {
                        if (typeof value === "number") {
                            setValue(value);
                            handleEdit({ attr: "strokeWidth", value: String(value) });
                        }
                    }}
                />
            </Stack>
            <Stack gap={0.25}>
                <Typography fontSize={12}>Stroke Style</Typography>
                <ToggleButtonGroup
                    variant="outlined"
                    size="sm"
                    defaultValue={currentObject?.strokeStyle}
                    onChange={(_, value) => {
                        if (typeof value === "string") {
                            handleEdit({ attr: "strokeStyle", value });
                        }
                    }}
                    sx={{
                        "> button": {
                            width: "100%",
                            minHeight: 28,
                            fontSize: 12,
                            fontWeight: "normal",
                            paddingBlock: 0,
                            paddingInline: 1,
                            "&:first-of-type": {
                                borderTopRightRadius: 0,
                                borderBottomRightRadius: 0,
                            },
                            "&:last-of-type": {
                                borderTopLeftRadius: 0,
                                borderBottomLeftRadius: 0,
                            },
                        },
                    }}
                >
                    <Button value="solid">Solid</Button>
                    <Button value="dashed">Dashed</Button>
                    <Button value="dotted">Dotted</Button>
                </ToggleButtonGroup>
            </Stack>
        </>
    );
}
