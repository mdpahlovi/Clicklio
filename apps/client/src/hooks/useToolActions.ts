import { circle, getRandomColor } from "@/constants";
import { useCanvasStore } from "@/stores/canvas/useCanvasStore";
import type { BuildRecord, ShapeEvent } from "@/types";
import { getVisibleCenter } from "@/utils/utils";
import Konva from "konva";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import { v4 as uuid } from "uuid";

type ToolActionsProps = {
    stageRef: React.RefObject<Konva.Stage | null>;
    controlLayerRef: React.RefObject<Konva.Layer | null>;
    contentLayerRef: React.RefObject<Konva.Layer | null>;
    sessionLayerRef: React.RefObject<Konva.Layer | null>;
    selectedToolRef: React.RefObject<string | null>;
    throttleSyncShape: (event: ShapeEvent) => void;
    handleBuildRecord: (prop: BuildRecord) => void;
};

export function useToolActions({
    stageRef,
    controlLayerRef,
    contentLayerRef,
    sessionLayerRef,
    selectedToolRef,
    throttleSyncShape,
    handleBuildRecord,
}: ToolActionsProps) {
    const { tool, webcam, setTool, setWebcam, setWebcamLoading } = useCanvasStore();

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const webcamRef = useRef<Konva.Image | null>(null);
    const animRef = useRef<Konva.Animation | null>(null);

    const handleImageUpload = useCallback(() => {
        const stage = stageRef.current;
        const layer = contentLayerRef.current;
        if (!stage || !layer) return;

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.style.display = "none";

        const cleanup = () => {
            if (document.body.contains(fileInput)) {
                document.body.removeChild(fileInput);
            }
            fileInput.onchange = null;
            setTool("select");
        };

        fileInput.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) {
                cleanup();
                return;
            }

            if (!file.type.startsWith("image/")) {
                toast.error("Please select a valid image file");
                cleanup();
                return;
            }

            if (file.size > 500 * 1024) {
                toast.error("Please select a image under 500KB");
                cleanup();
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                Konva.Image.fromURL(
                    reader.result as string,
                    (image) => {
                        const canvasCenter = getVisibleCenter(stage);
                        const height = 192 * (image.height() / image.width());
                        const stroke = getRandomColor().stroke;

                        image.setAttrs({
                            x: canvasCenter.x - 192 / 2,
                            y: canvasCenter.y - height / 2,
                            imageSrc: reader.result as string,
                            width: 192,
                            height,
                            stroke,
                            strokeWidth: 1,
                            id: uuid(),
                            draggable: true,
                            perfectDrawEnabled: false,
                        });

                        layer.add(image);

                        throttleSyncShape({
                            type: "CREATE",
                            shapeId: image.id(),
                            shapeData: image.toObject(),
                        });
                        handleBuildRecord({
                            kind: "action",
                            type: "CREATE",
                            shapes: [image],
                        });
                        cleanup();
                    },
                    (_error) => {
                        toast.error("Failed to load file. Please try again.");
                        cleanup();
                    },
                );

                reader.onload = null;
                reader.onerror = null;
            };

            reader.onerror = () => {
                toast.error("Failed to read file. Please try again.");
                reader.onload = null;
                reader.onerror = null;
                cleanup();
            };

            reader.readAsDataURL(file);
        };

        document.body.appendChild(fileInput);
        fileInput.click();
    }, []);

    const startWebcam = useCallback(async () => {
        const stage = stageRef.current;
        const layer = sessionLayerRef.current;
        if (!stage || !layer) return;

        setWebcamLoading(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 },
                audio: false,
            });

            streamRef.current = stream;

            const video = document.createElement("video");
            video.autoplay = true;
            video.muted = true;
            video.playsInline = true;
            video.srcObject = stream;
            videoRef.current = video;

            video.onerror = (_error) => {
                toast.error("Camera feed error");
                setWebcam(false);
            };

            stream.getVideoTracks().forEach((track) => {
                track.onended = () => {
                    toast.error("Camera disconnected");
                    setWebcam(false);
                };
            });

            await new Promise<void>((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error("Video load timeout"));
                }, 10000);

                video.onloadedmetadata = () => {
                    clearTimeout(timeout);
                    video.onloadedmetadata = null;
                    resolve();
                };
            });

            await video.play();

            const canvasCenter = getVisibleCenter(stage);
            const height = 192 * (video.videoHeight / video.videoWidth);
            const stroke = getRandomColor().stroke;

            const webcamImage = new Konva.Image({
                image: video,
                x: canvasCenter.x - 192 / 2,
                y: canvasCenter.y - height / 2,
                width: 192,
                height,
                stroke,
                strokeWidth: 1,
                name: "Webcam",
                draggable: true,
                perfectDrawEnabled: false,
            });

            webcamRef.current = webcamImage;
            layer.add(webcamImage);

            const animation = new Konva.Animation(() => {}, layer);
            animRef.current = animation;
            animation.start();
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
            setWebcam(false);
        } finally {
            setWebcamLoading(false);
        }
    }, []);

    const stopWebcam = useCallback(() => {
        setWebcamLoading(true);

        if (animRef.current) {
            animRef.current.stop();
            animRef.current = null;
        }

        if (webcamRef.current) {
            webcamRef.current.remove();
            webcamRef.current.destroy();
            webcamRef.current = null;
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => {
                track.stop();
                track.onended = null;
            });
            streamRef.current = null;
        }

        if (videoRef.current) {
            videoRef.current.onerror = null;
            videoRef.current.onloadedmetadata = null;

            videoRef.current.pause();
            videoRef.current.srcObject = null;
            videoRef.current.removeAttribute("src");

            if (videoRef.current.parentNode) {
                videoRef.current.parentNode.removeChild(videoRef.current);
            }

            videoRef.current = null;
        }

        setTimeout(() => {
            setWebcamLoading(false);
        }, 500);
    }, []);

    useEffect(() => {
        if (webcam) {
            startWebcam();
        } else {
            stopWebcam();
        }

        return () => {
            stopWebcam();
        };
    }, [webcam]);

    useEffect(() => {
        const stage = stageRef.current;
        const controlLayer = controlLayerRef.current;
        const contentLayer = contentLayerRef.current;
        const sessionLayer = sessionLayerRef.current;
        if (!stage || !controlLayer || !contentLayer || !sessionLayer) return;

        switch (tool) {
            case "panning":
                stage.container().style.cursor = "grab";
                controlLayer.listening(false);
                contentLayer.listening(false);
                sessionLayer.listening(false);
                selectedToolRef.current = tool;
                break;
            case "select":
                stage.container().style.cursor = "default";
                controlLayer.listening(true);
                contentLayer.listening(true);
                sessionLayer.listening(true);
                selectedToolRef.current = tool;
                break;
            case "image":
                handleImageUpload();
                break;
            case "eraser":
                stage.container().style.cursor = circle;
                controlLayer.listening(true);
                contentLayer.listening(true);
                sessionLayer.listening(true);
                selectedToolRef.current = tool;
                break;
            default:
                stage.container().style.cursor = "crosshair";
                controlLayer.listening(false);
                contentLayer.listening(false);
                sessionLayer.listening(false);
                selectedToolRef.current = tool;
                break;
        }
    }, [tool]);

    return null;
}
