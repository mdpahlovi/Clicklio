import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

export default function OfflineIndicator() {
    const [offline, setOffline] = useState(!navigator.onLine);

    useEffect(() => {
        const goOffline = () => {
            setOffline(true);
            toast.info("You're offline — your work is saved locally and will sync when you reconnect.");
        };
        const goOnline = () => {
            setOffline(false);
            toast.success("Back online.");
        };

        window.addEventListener("offline", goOffline);
        window.addEventListener("online", goOnline);
        return () => {
            window.removeEventListener("offline", goOffline);
            window.removeEventListener("online", goOnline);
        };
    }, []);

    if (!offline) return null;

    return (
        <div className="fixed top-4 right-4 z-9999 flex items-center gap-2 border border-amber-500 rounded-full bg-amber-500 w-34 px-4 py-3 text-sm font-medium text-black">
            <WifiOff className="size-4" />
            Offline
        </div>
    );
}
