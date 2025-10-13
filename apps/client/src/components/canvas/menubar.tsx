import { DeleteIcon, DownloadIcon, HelpIcon, ImageDownloadIcon, UploadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/ui/logo";
import { downloadImage } from "@/utils/download";
import { cn } from "@/utils/utils";
import Konva from "konva";
import React, { Fragment } from "react";

type MenubarProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};
type MenuItemProps = {
    label: string;
    icon: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
};

export default function MenubarCom({ stageRef, setIsOpen }: MenubarProps) {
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
            disabled: true,
        },
    ];

    return (
        <MenubarSheet>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost">
                        <Logo size={24} />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="ml-4">
                    {menuItems.map((item, idx) => {
                        const isLastItem = idx === menuItems.length - 1;
                        return (
                            <Fragment key={idx}>
                                <DropdownMenuItem
                                    variant={isLastItem ? "destructive" : "default"}
                                    onClick={item.onClick}
                                    disabled={item.disabled}
                                >
                                    {item.icon}
                                    {item.label}
                                </DropdownMenuItem>
                                {!isLastItem ? <DropdownMenuSeparator /> : null}
                            </Fragment>
                        );
                    })}
                </DropdownMenuContent>
            </DropdownMenu>
        </MenubarSheet>
    );
}

function MenubarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background border fixed top-4 left-4 z-10 rounded-full p-1", className)} {...props}></div>;
}
