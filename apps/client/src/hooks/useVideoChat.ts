import { getRandomColor } from "@/constants";
import type { Anchor } from "@/constants/konva/Anchor";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useVideoChatStore } from "@/stores/canvas/useVideoChatStore";
import { socket, socketResponse } from "@/utils/socket";
import { getCanvasCenter, setTransformer } from "@/utils/utils";
import Konva from "konva";
import { Device, types } from "mediasoup-client";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "react-toastify";

type VideoChatProps = {
    room: string | null;
    stageRef: React.RefObject<Konva.Stage | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    animationRef: React.RefObject<Konva.Animation | null>;
    trRef: React.RefObject<Konva.Transformer | null>;
    arRef: React.RefObject<Anchor | null>;
};

type CreateRouterResponse = { rtpCapabilities: types.RtpCapabilities };

type CreateTransportResponse = {
    id: string;
    iceParameters: types.IceParameters;
    iceCandidates: types.IceCandidate[];
    dtlsParameters: types.DtlsParameters;
    sctpParameters: types.SctpParameters;
};

type CreateProducerResponse = {
    id: string;
};

export function useVideoChat({ room, stageRef, sessionLayerRef, animationRef, trRef, arRef }: VideoChatProps) {
    const { setCurrentObject } = useCanvasStore();
    const { localStream, setInitialized, setLoading } = useVideoChatStore();

    const deviceRef = useRef<Device | null>(null);
    const sendTransportRef = useRef<types.Transport | null>(null);
    const recvTransportRef = useRef<types.Transport | null>(null);

    const producersRef = useRef<Map<string, types.Producer>>(new Map());
    const localDataRef = useRef<{ stream: MediaStream; element: HTMLVideoElement } | null>(null);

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

    const openCamera = useCallback(async () => {
        const stage = stageRef.current;
        const layer = sessionLayerRef.current;
        const animation = animationRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        if (!stage || !layer || !animation || !tr || !ar) return;

        setLoading(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 },
                audio: true,
            });

            const video = document.createElement("video");
            video.autoplay = true;
            video.muted = true;
            video.playsInline = true;
            video.srcObject = stream;

            localDataRef.current = { stream, element: video };

            await video.play();

            const canvasCenter = getCanvasCenter(stage);
            const height = 256 * (video.videoHeight / video.videoWidth);
            const stroke = getRandomColor().stroke;

            const camera = new Konva.Image({
                image: video,
                x: canvasCenter.x - 256 / 2,
                y: canvasCenter.y - height / 2,
                width: 256,
                height,
                stroke,
                strokeWidth: 1,
                name: `Video_${socket.id}`,
                draggable: true,
                perfectDrawEnabled: false,
            });

            layer.add(camera);
            if (!animation.isRunning()) animation.start();
            setTransformer(tr, ar, [camera], setCurrentObject);

            const sendTransport = sendTransportRef.current;
            if (!room || !sendTransport) return;

            sendTransport.on("produce", async (parameters, callback, errBack) => {
                try {
                    const producerResponse = await socketResponse<CreateProducerResponse>("create:producer", {
                        room,
                        transportId: sendTransport.id,
                        kind: parameters.kind,
                        rtpParameters: parameters.rtpParameters,
                    });
                    callback({ id: producerResponse.data.id });
                } catch (error) {
                    errBack(error as Error);
                }
            });

            const audioProducer = await sendTransport.produce({ track: stream.getAudioTracks()[0] });
            const videoProducer = await sendTransport.produce({ track: stream.getVideoTracks()[0], encodings: [{ maxBitrate: 500000 }] });

            producersRef.current.set("audio", audioProducer);
            producersRef.current.set("video", videoProducer);
        } catch (error: any) {
            let message = "Could not access camera";

            if (error.name === "NotAllowedError") {
                message = "Camera permission denied";
            } else if (error.name === "NotFoundError") {
                message = "No camera found";
            } else if (error.name === "NotReadableError") {
                message = "Camera is already in use";
            } else if (error.message) {
                message = error.message;
            }

            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, [room]);

    const stopCamera = useCallback(() => {
        const layer = sessionLayerRef.current;
        const tr = trRef.current;
        const ar = arRef.current;
        const localData = localDataRef.current;
        if (!layer || !tr || !ar || !localData) return;

        const camera = layer.findOne(`.Video_${socket.id}`);
        if (!camera) return;

        setLoading(true);

        localData.stream.getTracks().forEach((track) => {
            track.stop();
            track.onended = null;
        });
        localData.element.remove();
        localDataRef.current = null;

        camera.destroy();

        setTransformer(tr, ar, [], setCurrentObject);

        setLoading(false);
    }, [room]);

    useEffect(() => {
        if (localStream) {
            openCamera();
        } else {
            stopCamera();
        }

        return () => {
            stopCamera();
        };
    }, [localStream]);

    return { createDevice };
}
