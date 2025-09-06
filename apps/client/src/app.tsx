import { ToastProvider } from "@/components/ui/toast-provider";
import { CssVarsProvider } from "@mui/joy";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { RouterProvider } from "react-router-dom";
import router from "./routes";
import themes from "./themes";

export default function App() {
    return (
        <CssVarsProvider defaultMode="light" theme={themes}>
            <GoogleOAuthProvider clientId={import.meta.env.VITE_APP_GOOGLE_CLIENT_ID}>
                <ToastProvider />
                <RouterProvider router={router} />
            </GoogleOAuthProvider>
        </CssVarsProvider>
    );
}
