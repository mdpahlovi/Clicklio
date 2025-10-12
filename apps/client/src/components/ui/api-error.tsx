import { ErrorIcon, RefreshIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

interface RoomErrorProps {
    onRetry?: () => void;
}

export default function ApiError({ onRetry }: RoomErrorProps) {
    return (
        <div className="w-full h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
                <div className="flex items-center justify-center w-20 h-20 rounded-full bg-destructive/5 text-destructive">
                    <ErrorIcon size={48} />
                </div>
                <div className="text-center grid gap-2">
                    <h4>Something went wrong</h4>
                    <p>An unexpected error occurred while please try again</p>
                </div>
                {onRetry && (
                    <Button variant="destructive" onClick={onRetry}>
                        <RefreshIcon />
                        Try Again
                    </Button>
                )}
            </div>
        </div>
    );
}
