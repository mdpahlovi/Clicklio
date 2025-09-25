import { socket, socketResponse } from "@/utils/socket";
import { Device, type types } from "mediasoup-client";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

export type MediaKind = "audio" | "camera" | "screen";

export type ClientTracks<T> = { audio: T; camera: T; screen: T };

export type CreateTransportResponse = {
    id: string;
    iceParameters: types.IceParameters;
    iceCandidates: types.IceCandidate[];
    dtlsParameters: types.DtlsParameters;
    sctpParameters: types.SctpParameters;
    producers: { id: string; kind: types.MediaKind }[];
};

export type CreateProducerResponse = {
    id: string;
};

export type CreateConsumerResponse = {
    id: string;
    clientId: string;
    producerId: string;
    kind: types.MediaKind;
    rtpParameters: types.RtpParameters;
};

export type RemoteClientData = {
    clientId: string;
    stream: MediaStream;
    consumers: Map<string, types.Consumer>;
};

export type ProducerData = { id: string };

export function useVideoChat({ room, device }: { room: string; device: Device }) {
    const [isStarted, setIsStarted] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [remoteTracksCount, setRemoteTracksCount] = useState(0);
    const [clientTracksState, setClientTracksState] = useState<ClientTracks<boolean>>({
        audio: false,
        camera: false,
        screen: false,
    });

    const sendTransportRef = useRef<types.Transport | null>(null);
    const recvTransportRef = useRef<types.Transport | null>(null);
    const producersRef = useRef<Map<MediaKind, ProducerData>>(new Map());
    const remoteClientRef = useRef<Map<string, RemoteClientData>>(new Map());
    const clientTracksRef = useRef<ClientTracks<MediaStreamTrack | null>>({ audio: null, camera: null, screen: null });
    const clientStreamRef = useRef<MediaStream>(new MediaStream());

    const createReceiveTransport = useCallback(async (): Promise<types.Transport> => {
        if (recvTransportRef.current) return recvTransportRef.current;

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

            recvTransportRef.current = recvTransport;
            return recvTransport;
        } catch (error) {
            throw new Error("Failed to create receive transport");
        }
    }, [device, room]);

    const createConsumer = useCallback(
        async (producerId: string, _kind: types.MediaKind) => {
            try {
                const recvTransport = await createReceiveTransport();
                if (!recvTransport) return;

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

                let clientData = remoteClientRef.current.get(response.data.clientId);

                if (!clientData) {
                    clientData = {
                        clientId: response.data.clientId,
                        stream: new MediaStream(),
                        consumers: new Map(),
                    };
                    remoteClientRef.current.set(response.data.clientId, clientData);
                }

                clientData.stream.addTrack(consumer.track);
                clientData.consumers.set(producerId, consumer);

                setRemoteTracksCount((prev) => prev + 1);
            } catch (error) {
                toast.error((error as Error)?.message || "Failed to create consumer");
            }
        },
        [device, room, createReceiveTransport],
    );

    const createProducer = useCallback(async (sendTransport: types.Transport, track: MediaStreamTrack, mediaType: MediaKind) => {
        const producerOptions = {
            track,
            ...(mediaType !== "audio" && { encodings: [{ maxBitrate: 500000 }] }),
        };

        const producer = await sendTransport.produce(producerOptions);

        producersRef.current.set(mediaType, { id: producer.id });
        clientTracksRef.current[mediaType] = track;
        clientStreamRef.current.addTrack(track);
        setClientTracksState((prev) => ({ ...prev, [mediaType]: true }));
    }, []);

    const deleteProducer = useCallback(
        (mediaType: MediaKind) => {
            const producer = producersRef.current.get(mediaType);

            if (producer) {
                const track = clientTracksRef.current[mediaType];
                if (track) {
                    producersRef.current.delete(mediaType);
                    clientTracksRef.current[mediaType] = null;
                    clientStreamRef.current.removeTrack(track);
                    track.stop();
                }

                setClientTracksState((prev) => ({ ...prev, [mediaType]: false }));

                socket.emit("delete:producer", { room, producers: [producer.id] });
            }
        },
        [room],
    );

    const handleCreateProducer = useCallback(
        async ({ id, kind }: { id: string; kind: types.MediaKind }) => {
            await createConsumer(id, kind);
        },
        [createConsumer],
    );

    const handleDeleteProducer = useCallback(({ producers }: { producers: string[] }) => {
        const deletableClients = new Set<string>();

        remoteClientRef.current.forEach((clientData, clientId) => {
            const hasDeletableProducer = producers.some((id) => clientData.consumers.has(id));
            if (hasDeletableProducer) {
                deletableClients.add(clientId);
            }
        });

        deletableClients.forEach((clientId) => {
            const clientData = remoteClientRef.current.get(clientId);
            if (!clientData) return;

            producers.forEach((producerId) => {
                const consumer = clientData.consumers.get(producerId);
                if (consumer) {
                    clientData.stream.removeTrack(consumer.track);
                    clientData.consumers.delete(producerId);
                    consumer.close();
                }
            });

            if (clientData.consumers.size === 0) {
                remoteClientRef.current.delete(clientId);
            }
        });

        setRemoteTracksCount((prev) => prev - 1);
    }, []);

    const handleSwitchAudio = useCallback(async () => {
        const sendTransport = sendTransportRef.current;
        if (!sendTransport) return;

        if (clientTracksState.audio) {
            deleteProducer("audio");
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                await createProducer(sendTransport, stream.getAudioTracks()[0], "audio");
            } catch (error) {
                toast.error("Failed to access microphone");
            }
        }
    }, [clientTracksState.audio, createProducer, deleteProducer]);

    const handleSwitchCamera = useCallback(async () => {
        const sendTransport = sendTransportRef.current;
        if (!sendTransport) return;

        if (clientTracksState.camera) {
            deleteProducer("camera");
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (clientTracksState.screen) deleteProducer("screen");
                await createProducer(sendTransport, stream.getVideoTracks()[0], "camera");
            } catch (error) {
                toast.error("Failed to access camera");
            }
        }
    }, [clientTracksState.camera, clientTracksState.screen, createProducer, deleteProducer]);

    const handleSwitchScreen = useCallback(async () => {
        const sendTransport = sendTransportRef.current;
        if (!sendTransport) return;

        if (clientTracksState.screen) {
            deleteProducer("screen");
        } else {
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                if (clientTracksState.camera) deleteProducer("camera");
                await createProducer(sendTransport, stream.getVideoTracks()[0], "screen");

                stream.getVideoTracks()[0].onended = () => {
                    deleteProducer("screen");
                };
            } catch (error) {
                toast.error("Failed to share screen");
            }
        }
    }, [clientTracksState.screen, clientTracksState.camera, createProducer, deleteProducer]);

    const handleStartVideoChat = useCallback(async () => {
        setIsLoading(true);
        let stream: MediaStream | null = null;

        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
            });

            const transportResponse = await socketResponse<CreateTransportResponse>("create:send:transport", { room });

            for (const producer of transportResponse.data.producers) {
                await createConsumer(producer.id, producer.kind);
            }

            const sendTransport = device.createSendTransport({
                id: transportResponse.data.id,
                iceParameters: transportResponse.data.iceParameters,
                iceCandidates: transportResponse.data.iceCandidates,
                dtlsParameters: transportResponse.data.dtlsParameters,
                sctpParameters: transportResponse.data.sctpParameters,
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

            await createProducer(sendTransport, stream.getVideoTracks()[0], "camera");
            await createProducer(sendTransport, stream.getAudioTracks()[0], "audio");

            sendTransportRef.current = sendTransport;
            setIsStarted(true);
        } catch (error) {
            if (stream) {
                stream.getTracks().forEach((track) => track.stop());
            }
            toast.error((error as Error)?.message || "Failed to join conference");
        } finally {
            setIsLoading(false);
        }
    }, [device, room, createConsumer, createProducer]);

    const handleStopVideoChat = useCallback(() => {
        Object.values(clientTracksRef.current).forEach((track) => {
            if (track) {
                track.stop();
                clientStreamRef.current.removeTrack(track);
            }
        });

        remoteClientRef.current.forEach((clientData) => {
            clientData.stream.getTracks().forEach((track) => {
                track.stop();
                clientData.stream.removeTrack(track);
            });
            clientData.consumers.forEach((consumer) => consumer.close());
        });

        sendTransportRef.current?.close();
        recvTransportRef.current?.close();
        sendTransportRef.current = null;
        recvTransportRef.current = null;
        producersRef.current.clear();
        remoteClientRef.current.clear();
        clientTracksRef.current = { audio: null, camera: null, screen: null };
        clientStreamRef.current = new MediaStream();

        setRemoteTracksCount(0);
        setClientTracksState({ audio: false, camera: false, screen: false });
        setIsStarted(false);

        socket.emit("remove:client", { room });
    }, [room]);

    useEffect(() => {
        if (!isStarted) return;

        socket.on("create:producer", handleCreateProducer);
        socket.on("delete:producer", handleDeleteProducer);

        return () => {
            socket.off("create:producer", handleCreateProducer);
            socket.off("delete:producer", handleDeleteProducer);
        };
    }, [isStarted, handleCreateProducer, handleDeleteProducer]);

    useEffect(() => {
        return () => {
            handleStopVideoChat();
        };
    }, [handleStopVideoChat]);

    return {
        isStarted,
        isLoading,
        remoteTracksCount,
        clientTracksState,
        remoteClientRef,
        clientStreamRef,
        handleStartVideoChat,
        handleStopVideoChat,
        handleSwitchAudio,
        handleSwitchCamera,
        handleSwitchScreen,
    };
}
