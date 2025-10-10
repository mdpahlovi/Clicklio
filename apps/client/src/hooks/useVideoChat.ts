import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import { socketResponse } from "@/utils/socket";
import { Device, types } from "mediasoup-client";
import { useCallback, useRef } from "react";
import toast from "react-hot-toast";

type CreateRouterResponse = { rtpCapabilities: types.RtpCapabilities };

export type CreateTransportResponse = {
    id: string;
    iceParameters: types.IceParameters;
    iceCandidates: types.IceCandidate[];
    dtlsParameters: types.DtlsParameters;
    sctpParameters: types.SctpParameters;
};

export function useVideoChat({ room }: { room: string | null }) {
    const { setInitialized, setLoading } = useVideoChatStore();

    const deviceRef = useRef<Device | null>(null);
    const sendTransportRef = useRef<types.Transport | null>(null);
    const recvTransportRef = useRef<types.Transport | null>(null);

    const createDevice = useCallback(async () => {
        if (!room) return;

        try {
            setLoading(true);
            const response = await socketResponse<CreateRouterResponse>("create:router", { room });

            const device = new Device();
            await device.load({ routerRtpCapabilities: response.data.rtpCapabilities });

            const [sendTransport, recvTransport] = await Promise.all([
                createSendTransport(room, device),
                createRecvTransport(room, device),
            ]);

            deviceRef.current = device;
            sendTransportRef.current = sendTransport;
            recvTransportRef.current = recvTransport;
            setInitialized(true);
        } catch (error) {
            toast.error((error as Error)?.message || "Failed to create router");
        } finally {
            setLoading(false);
        }
    }, [room]);

    const createSendTransport = useCallback(async (room: string, device: Device) => {
        try {
            const response = await socketResponse<CreateTransportResponse>("create:send:transport", { room });

            const sendTransport = device.createSendTransport({
                id: response.data.id,
                iceParameters: response.data.iceParameters,
                iceCandidates: response.data.iceCandidates,
                dtlsParameters: response.data.dtlsParameters,
                sctpParameters: response.data.sctpParameters,
            });

            sendTransport.on("connect", async ({ dtlsParameters }, callback, errBack) => {
                try {
                    await socketResponse("connect:send:transport", {
                        room,
                        transportId: sendTransport.id,
                        dtlsParameters,
                    });
                    callback();
                } catch (error) {
                    errBack(error as Error);
                }
            });

            return sendTransport;
        } catch (error) {
            throw new Error("Failed to create send transport");
        }
    }, []);

    const createRecvTransport = useCallback(async (room: string, device: Device) => {
        try {
            const response = await socketResponse<CreateTransportResponse>("create:receive:transport", { room });

            const recvTransport = device.createRecvTransport({
                id: response.data.id,
                iceParameters: response.data.iceParameters,
                iceCandidates: response.data.iceCandidates,
                dtlsParameters: response.data.dtlsParameters,
                sctpParameters: response.data.sctpParameters,
            });

            recvTransport.on("connect", async ({ dtlsParameters }, callback, errBack) => {
                try {
                    await socketResponse("connect:receive:transport", {
                        room,
                        transportId: recvTransport.id,
                        dtlsParameters,
                    });
                    callback();
                } catch (error) {
                    errBack(error as Error);
                }
            });

            return recvTransport;
        } catch (error) {
            throw new Error("Failed to create recv transport");
        }
    }, []);

    return { createDevice };
}
