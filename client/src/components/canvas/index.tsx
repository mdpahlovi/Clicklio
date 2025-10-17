import BottomTooler from "./bottom-tooler";
import FloatingMenu from "./floating-menu";
import Menubar from "./menubar";
import RemoteCursor from "./remote-cursor";
import Toolbar from "./toolbar";

export default function Canvas() {
    return (
        <>
            <Menubar />
            <FloatingMenu />
            <Toolbar />
            <BottomTooler />
            <RemoteCursor />
        </>
    );
}
