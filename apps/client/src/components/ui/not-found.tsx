import { PlusIcon, SearchOffIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

export default function NotFound({ onClick }: { onClick?: () => void }) {
    return (
        <div className="w-full h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-muted text-muted-foreground">
                    <SearchOffIcon size={48} />
                </div>
                <div className="text-center grid gap-2">
                    <h4>Room Not Found</h4>
                    <p>No content found on this page. Please create a new room.</p>
                </div>
                <Button onClick={onClick}>
                    <PlusIcon />
                    Create Room
                </Button>
            </div>
        </div>
    );
}
