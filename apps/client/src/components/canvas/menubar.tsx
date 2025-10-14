import { DeleteIcon, DownloadIcon, HelpIcon, ImageDownloadIcon, UploadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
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

type MenubarProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
};

export default function MenubarCom({ stageRef }: MenubarProps) {
    return (
        <MenubarSheet>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost">
                        <Logo size={24} />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="ml-4">
                    <DropdownMenuItem variant="default" disabled>
                        <UploadIcon />
                        Open
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="default" disabled>
                        <DownloadIcon />
                        Save as
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        variant="default"
                        onClick={() => {
                            if (stageRef.current) {
                                downloadImage(
                                    stageRef.current.toDataURL({
                                        pixelRatio: 2,
                                    }),
                                );
                            }
                        }}
                    >
                        <ImageDownloadIcon />
                        Export image
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DialogTrigger asChild>
                        <DropdownMenuItem variant="default">
                            <HelpIcon />
                            Shortcuts
                        </DropdownMenuItem>
                    </DialogTrigger>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" disabled>
                        <DeleteIcon />
                        Reset canvas
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </MenubarSheet>
    );
}

function MenubarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background border fixed top-4 left-4 z-10 rounded-full p-1", className)} {...props}></div>;
}
