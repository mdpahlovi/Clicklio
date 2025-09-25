import { DeleteIcon, DownloadIcon, HelpIcon, ImageDownloadIcon, MenuIcon, UploadIcon } from "@/components/icons";
import { downloadImage } from "@/utils/download";
import { Dropdown, IconButton, Menu, MenuButton, MenuItem, Sheet, styled } from "@mui/joy";
import Konva from "konva";
import React from "react";

type MenubarProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};
type MenuItemProps = {
    label: string;
    icon: React.ReactNode;
    color?: "danger";
    onClick?: () => void;
    disabled?: boolean;
};

export default function Menubar({ stageRef, setIsOpen }: MenubarProps) {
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
            onClick: () => {
                if (stageRef.current) {
                    downloadImage(
                        stageRef.current.toDataURL({
                            pixelRatio: 2,
                        }),
                    );
                }
            },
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
            disabled: true,
        },
    ];

    return (
        <MenubarSheet>
            <Dropdown>
                <MenuButton slots={{ root: IconButton }}>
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
