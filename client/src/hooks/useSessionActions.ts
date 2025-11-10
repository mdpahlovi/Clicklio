import { Device } from "mediasoup-client";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import type Konva from "konva";
import type { types } from "mediasoup-client";
import { Session } from "@/constants/konva";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import { useSessionStore } from "@/stores/canvas/useSessionStore";
import { socket, socketResponse } from "@/utils/socket";
import { getLayer, getOverlayNode, updateTransformer } from "@/utils/utils";

type SessionProps = {
    roomRef: React.RefObject<string | null>;
    stageRef: React.RefObject<Konva.Stage | null>;
    animationRef: React.RefObject<Konva.Animation | null>;
};

type CreateRouterResponse = { rtpCapabilities: types.RtpCapabilities };

type CreateTransportResponse = {
    id: string;
    iceParameters: types.IceParameters;
    iceCandidates: Array<types.IceCandidate>;
    dtlsParameters: types.DtlsParameters;
    sctpParameters: types.SctpParameters;
};

type CreateProducerResponse = {
    id: string;
};

type CreateConsumerResponse = {
    id: string;
    clientId: string;
    producerId: string;
    kind: types.MediaKind;
    rtpParameters: types.RtpParameters;
};

type LocalData = {
    stream: MediaStream;
    video: HTMLVideoElement;
    shape: Session;
};

type RemoteClientData = {
    stream: MediaStream;
    video: HTMLVideoElement;
    shape: Session;
    consumers: Map<string, types.Consumer>;
};

export function useSessionActions({ roomRef, stageRef, animationRef }: SessionProps) {
    const setSelectedNode = useCanvasStore((state) => state.setSelectedNode);
    const setInitialized = useSessionStore((state) => state.setInitialized);
    const setLoading = useSessionStore((state) => state.setLoading);
    const setLocalStream = useSessionStore((state) => state.setLocalStream);

    const deviceRef = useRef<Device | null>(null);
    const sendTransportRef = useRef<types.Transport | null>(null);
    const recvTransportRef = useRef<types.Transport | null>(null);

    const localDataRef = useRef<LocalData | null>(null);
    const producersRef = useRef<Map<string, types.Producer>>(new Map());

    const remoteClientsRef = useRef<Map<string, RemoteClientData>>(new Map());

    const startSession = useCallback(async (room: string) => {
        try {
            stopCamera();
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

            socket.emit("initial:producer", { room });

            setInitialized(true);
        } catch (error) {
            toast.error((error as Error).message || "Failed to create router");
        } finally {
            setLoading(false);
        }
    }, []);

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

    const createConsumer = useCallback(async (producerId: string) => {
        const room = roomRef.current;
        const stage = stageRef.current;
        const animation = animationRef.current;
        const device = deviceRef.current;
        const recvTransport = recvTransportRef.current;
        if (!room || !stage || !animation || !device || !recvTransport) return;
        const layer = getLayer(stage, "Animate");

        try {
            const response = await socketResponse<CreateConsumerResponse>("create:consumer", {
                room,
                transportId: recvTransport.id,
                producerId,
                rtpCapabilities: device.rtpCapabilities,
            });

            const consumer = await recvTransport.consume({
                id: response.data.id,
                producerId: response.data.producerId,
                kind: response.data.kind,
                rtpParameters: response.data.rtpParameters,
            });

            let clientData = remoteClientsRef.current.get(response.data.clientId);

            if (!clientData) {
                const stream = new MediaStream();
                stream.addTrack(consumer.track);

                const video = document.createElement("video");
                video.autoplay = true;
                video.muted = true;
                video.playsInline = true;
                video.srcObject = stream;

                await video.play();

                const shape = new Session({
                    image: video,
                    id: response.data.clientId,
                    draggable: true,
                    perfectDrawEnabled: false,
                });

                layer.add(shape);
                shape.setDefaultAttrs();

                if (!animation.isRunning()) animation.start();

                clientData = {
                    stream,
                    video,
                    shape,
                    consumers: new Map([[producerId, consumer]]),
                };

                remoteClientsRef.current.set(response.data.clientId, clientData);
            } else {
                clientData.stream.addTrack(consumer.track);
                clientData.consumers.set(producerId, consumer);
            }
        } catch (error) {
            toast.error((error as Error).message || "Failed to create consumer");
        }
    }, []);

    const deleteProducer = useCallback((producer: Array<string>) => {
        const stage = stageRef.current;
        if (!stage) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        remoteClientsRef.current.forEach((clientData, clientId) => {
            let consumersRemoved = false;
            for (const producerId of producer) {
                const consumer = clientData.consumers.get(producerId);
                if (consumer) {
                    clientData.stream.removeTrack(consumer.track);
                    clientData.consumers.delete(producerId);
                    consumer.close();
                    consumersRemoved = true;
                }
            }

            if (consumersRemoved && clientData.consumers.size === 0) {
                updateTransformer(tr, ar, clientData.shape, setSelectedNode);

                clientData.video.remove();
                clientData.shape.destroy();
                remoteClientsRef.current.delete(clientId);
            }
        });
    }, []);

    useEffect(() => {
        socket.on("create:producer", async ({ id }) => await createConsumer(id));
        socket.on("delete:producer", ({ producer }) => deleteProducer(producer));

        return () => {
            socket.off("create:producer");
            socket.off("delete:producer");
        };
    }, []);

    const openCamera = useCallback(async () => {
        const stage = stageRef.current;
        const animation = animationRef.current;
        if (!stage || !animation) return;
        const layer = getLayer(stage, "Animate");

        setLoading(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 320, height: 320 },
                audio: true,
            });

            const video = document.createElement("video");
            video.autoplay = true;
            video.muted = true;
            video.playsInline = true;
            video.srcObject = stream;

            await video.play();

            const shape = new Session({
                image: video,
                id: socket.id,
                draggable: true,
                perfectDrawEnabled: false,
            });

            layer.add(shape);
            shape.setDefaultAttrs();

            if (!animation.isRunning()) animation.start();

            localDataRef.current = { stream, video, shape };

            const room = roomRef.current;
            const sendTransport = sendTransportRef.current;
            if (room && sendTransport) {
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

                const audioProducer = await sendTransport.produce({
                    track: stream.getAudioTracks()[0],
                });
                const videoProducer = await sendTransport.produce({
                    track: stream.getVideoTracks()[0],
                    encodings: [{ maxBitrate: 500000 }],
                });

                producersRef.current.set("audio", audioProducer);
                producersRef.current.set("video", videoProducer);
            }

            setLocalStream(true);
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
    }, []);

    const stopCamera = useCallback(() => {
        const stage = stageRef.current;
        const localData = localDataRef.current;
        if (!stage || !localData) return;
        const tr = getOverlayNode(stage, "TR");
        const ar = getOverlayNode(stage, "AR");

        setLoading(true);

        updateTransformer(tr, ar, localData.shape, setSelectedNode);

        localData.stream.getTracks().forEach((track) => {
            track.stop();
            track.onended = null;
        });
        localData.video.remove();
        localData.shape.destroy();
        localDataRef.current = null;

        const room = roomRef.current;
        const producers = producersRef.current;
        if (room && producers.size) {
            const producer: Array<string> = [];
            producers.forEach((p) => {
                producer.push(p.id);
                p.close();
            });

            producersRef.current.clear();

            socket.emit("delete:producer", { room, producer });
        }

        setLoading(false);
        setLocalStream(false);
    }, []);

    const resetSession = useCallback(() => {
        setLoading(true);

        if (localDataRef.current) {
            localDataRef.current.stream.getTracks().forEach((track) => track.stop());
            localDataRef.current.video.remove();
            localDataRef.current.shape.destroy();
            localDataRef.current = null;
        }

        remoteClientsRef.current.forEach((clientData) => {
            clientData.consumers.forEach((consumer) => consumer.close());
            clientData.stream.getTracks().forEach((track) => track.stop());
            clientData.video.remove();
            clientData.shape.destroy();
        });
        remoteClientsRef.current.clear();

        const room = roomRef.current;
        const producers = producersRef.current;
        if (room && producers.size) {
            const producer: Array<string> = [];
            producers.forEach((p) => {
                producer.push(p.id);
                p.close();
            });

            producersRef.current.clear();

            socket.emit("delete:producer", { room, producer });
        }

        setLoading(false);
        setLocalStream(false);
    }, []);

    return {
        startSession,
        openCamera,
        stopCamera,
        resetSession,
    };
}
