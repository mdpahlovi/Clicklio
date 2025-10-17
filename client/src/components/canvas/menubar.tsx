import { useRef } from "react";
import GuideDialog from "./guide-dialog";
import ResetDialog from "./reset-dialog";
import { DeleteIcon, DownloadIcon, HelpIcon, ImageDownloadIcon, UploadIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/ui/logo";
import { useCanvas } from "@/contexts/CanvasContext";
import { downloadImage } from "@/utils/download";
import { cn } from "@/utils/utils";

export default function MenubarCom() {
    const { stageRef } = useCanvas();
    const guideTriggerRef = useRef<HTMLButtonElement>(null);
    const resetTriggerRef = useRef<HTMLButtonElement>(null);

    return (
        <>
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
                                        })
                                    );
                                }
                            }}
                        >
                            <ImageDownloadIcon />
                            Export image
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="default" onClick={() => guideTriggerRef.current?.click()}>
                            <HelpIcon />
                            Shortcuts
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => resetTriggerRef.current?.click()}>
                            <DeleteIcon />
                            Reset canvas
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </MenubarSheet>

            <Dialog>
                <DialogTrigger asChild>
                    <button ref={guideTriggerRef} className="hidden" />
                </DialogTrigger>
                <GuideDialog />
            </Dialog>

            <Dialog>
                <DialogTrigger asChild>
                    <button ref={resetTriggerRef} className="hidden" />
                </DialogTrigger>
                <ResetDialog />
            </Dialog>
        </>
    );
}

function MenubarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background border shadow fixed top-4 left-4 z-10 rounded-full p-1", className)} {...props}></div>;
}
