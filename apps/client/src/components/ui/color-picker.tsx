import { TickFillIcon } from "@/components/icons";
import { useEffect, useState } from "react";
import { useThrottledCallback } from "use-debounce";

type ColorPickerProps = {
    defaultValue?: string;
    onChange: (color: string) => void;
    presetColors?: string[];
};

export default function ColorPicker({ defaultValue = "", onChange, presetColors = [] }: ColorPickerProps) {
    const [color, setColor] = useState(defaultValue);

    const throttledSetColor = useThrottledCallback((newColor: string) => {
        setColor(newColor);
        onChange(newColor);
    }, 100);

    useEffect(() => {
        setColor(defaultValue);
    }, [defaultValue]);

    return (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 36px)", gap: 6 }}>
            <Button
                onClick={() => throttledSetColor("")}
                color="#FFFFFF"
                isSelected={color === ""}
                selectedIcon={
                    <div
                        style={{
                            position: "absolute",
                            zIndex: 1,
                            padding: 1,
                            backgroundColor: "#FFFFFF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: "50%",
                        }}
                    >
                        <TickFillIcon />
                    </div>
                }
            >
                <div
                    style={{
                        position: "absolute",
                        top: 0,
                        left: "50%",
                        bottom: 0,
                        width: 1,
                        backgroundColor: "#FF0000",
                        transform: "translateX(-50%) rotate(30deg)",
                    }}
                />
            </Button>
            {presetColors.map((presetColor) => (
                <Button
                    key={presetColor}
                    onClick={() => throttledSetColor(presetColor)}
                    color={presetColor}
                    isSelected={color === presetColor}
                />
            ))}
            <Button color="#FFFFFF" isSelected={color !== "" && !presetColors.includes(color)} selectedIcon={null}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 2.75C12.6904 2.75 13.25 3.30964 13.25 4V10.75H20C20.6904 10.75 21.25 11.3096 21.25 12C21.25 12.6904 20.6904 13.25 20 13.25H13.25V20C13.25 20.6904 12.6904 21.25 12 21.25C11.3096 21.25 10.75 20.6904 10.75 20V13.25H4C3.30964 13.25 2.75 12.6904 2.75 12C2.75 11.3096 3.30964 10.75 4 10.75H10.75V4C10.75 3.30964 11.3096 2.75 12 2.75Z"
                        fill="currentColor"
                    />
                </svg>
                <input
                    type="color"
                    value={color || "#000000"}
                    onChange={(e) => throttledSetColor(e.target.value)}
                    style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        opacity: 0,
                        cursor: "pointer",
                        border: "none",
                    }}
                />
            </Button>
        </div>
    );
}

type ButtonProps = {
    color: string;
    isSelected: boolean;
    selectedIcon?: React.ReactNode;
} & React.HTMLAttributes<HTMLButtonElement>;

function Button({ color, isSelected, selectedIcon = <TickFillIcon />, children, ...props }: ButtonProps) {
    return (
        <button
            style={{
                position: "relative",
                width: 36,
                height: 36,
                backgroundColor: color,
                color: "var(--joy-palette-primary-plainColor)",
                border: isSelected
                    ? "2px solid var(--joy-palette-primary-outlinedBorder)"
                    : "1px solid var(--joy-palette-neutral-outlinedBorder)",
                borderRadius: 18,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
            }}
            {...props}
        >
            {isSelected ? selectedIcon : null}
            {children}
        </button>
    );
}
