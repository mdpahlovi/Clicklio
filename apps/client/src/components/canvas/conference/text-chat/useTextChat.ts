import { useUserStore } from "@/stores/room/useUserStore";
import { socket } from "@/utils/socket";
import { useCallback, useState } from "react";
import { v4 as uuid } from "uuid";

export type MessageProps = {
    id: string;
    message: string;
    timestamp: string;
    sender: { clientId: string; name: string };
};

export function useTextChat() {
    const { currUser } = useUserStore();
    const [messages, setMessages] = useState<MessageProps[]>([]);

    const handleSend = useCallback(
        (message: string) => {
            if (!socket.connected || !currUser?.name) return;

            const newMessage: MessageProps = {
                id: uuid(),
                message,
                timestamp: new Date().toISOString(),
                sender: { clientId: socket.id!, name: currUser.name },
            };

            setMessages((prev) => [...prev, newMessage]);
        },
        [currUser],
    );

    return { messages, handleSend };
}
