import { CanvasProvider } from "@/contexts/CanvasContext";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { RouterProvider } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import router from "./routes";

export default function App() {
    return (
        <GoogleOAuthProvider clientId={import.meta.env.VITE_APP_GOOGLE_CLIENT_ID}>
            <CanvasProvider>
                <RouterProvider router={router} />
                <ToastContainer />
            </CanvasProvider>
        </GoogleOAuthProvider>
    );
}
