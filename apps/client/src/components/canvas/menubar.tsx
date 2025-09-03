import { DeleteIcon, DownloadIcon, HelpIcon, ImageDownloadIcon, MenuIcon, UploadIcon } from "@/components/icons";
import { useCanvasState } from "@/stores/canvas/useCanvasState";
import { useEventStore } from "@/stores/canvas/useEventStore";
import { downloadImage } from "@/utils/download";
import { Dropdown, IconButton, Menu, MenuButton, MenuItem, Sheet, styled } from "@mui/joy";
import Konva from "konva";
import React from "react";

type MenubarProps = {
    stage: Konva.Stage;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};
type MenuItemProps = {
    label: string;
    icon: React.ReactNode;
    color?: "danger";
    onClick?: () => void;
    disabled?: boolean;
};

export default function Menubar({ stage, setIsOpen }: MenubarProps) {
    const { resetEvent } = useEventStore();
    const { setRefresh } = useCanvasState();

    const menuItems: MenuItemProps[] = [
        {
            label: "Open",
            icon: <UploadIcon />,
            disabled: true,
        },
        {
            label: "Save as",
            icon: <DownloadIcon />,
            disabled: true,
        },
        {
            label: "Export image",
            icon: <ImageDownloadIcon />,
            onClick: () =>
                downloadImage(
                    stage.toDataURL({
                        pixelRatio: 2,
                    }),
                ),
        },
        {
            label: "Shortcuts",
            icon: <HelpIcon />,
            onClick: () => setIsOpen(true),
        },
        {
            label: "Reset canvas",
            icon: <DeleteIcon />,
            color: "danger",
            onClick: () => {
                resetEvent();
                setRefresh();
            },
        },
    ];

    return (
        <MenubarSheet>
            <Dropdown>
                <MenuButton component={IconButton} sx={{ p: 0, border: "none" }}>
                    <MenuIcon />
                </MenuButton>
                <Menu placement="bottom-start" sx={{ width: 224, zIndex: 99 }}>
                    {menuItems.map((item, idx) => (
                        <MenuItem key={idx} color={item.color} onClick={item.onClick} disabled={item.disabled}>
                            {item.icon}
                            {item.label}
                        </MenuItem>
                    ))}
                </Menu>
            </Dropdown>
        </MenubarSheet>
    );
}

const MenubarSheet = styled(Sheet)(() => ({
    position: "fixed",
    top: 16,
    left: 16,
    zIndex: 10,
    padding: 4,
    borderRadius: 99,
    display: "flex",
    gap: 4,
}));
