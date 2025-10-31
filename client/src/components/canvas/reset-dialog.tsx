import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCanvas } from "@/contexts/CanvasContext";
import { resetDatabase } from "@/utils/shapesDB";

export default function ResetDialog() {
    const { resetCanvas } = useCanvas();

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Confirm Reset</DialogTitle>
            </DialogHeader>
            <p>
                Are you sure you want to reset the canvas?
                <br />
                This action cannot be undone and all associated data will be permanently removed.
            </p>
            <div className="flex justify-end gap-4">
                <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                </DialogClose>
                <DialogClose asChild>
                    <Button
                        variant="destructive"
                        onClick={() => {
                            resetCanvas();
                            resetDatabase();
                        }}
                    >
                        Reset Canvas
                    </Button>
                </DialogClose>
            </div>
        </DialogContent>
    );
}
