import { CssVarsProvider } from "@mui/joy";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { RouterProvider } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import router from "./routes";
import themes from "./themes";

export default function App() {
    return (
        <CssVarsProvider defaultMode="light" theme={themes}>
            <GoogleOAuthProvider clientId={import.meta.env.VITE_APP_GOOGLE_CLIENT_ID}>
                <RouterProvider router={router} />
                <ToastContainer />
            </GoogleOAuthProvider>
        </CssVarsProvider>
    );
}
