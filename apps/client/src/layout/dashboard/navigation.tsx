import { CanvasFillIcon, FolderFillIcon, SettingFillIcon } from "@/components/icons";
import { cn } from "@/utils/utils";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
    {
        type: "Browse",
        children: [{ href: "/rooms", label: "Rooms", icon: <FolderFillIcon /> }],
    },
    {
        type: "Navigation",
        children: [
            { href: "/setting", label: "Setting", icon: <SettingFillIcon /> },
            { href: "/", label: "Back To Canvas", icon: <CanvasFillIcon /> },
        ],
    },
];

export default function Navigation() {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    return (
        <div className="grid gap-4">
            {navItems.map(({ type, children }, idx) => (
                <div key={idx} className="grid gap-2">
                    <h6 className="pl-3 text-xs text-muted-foreground uppercase">{type}</h6>
                    <div className="grid gap-2">
                        {children.map(({ href, icon, label }, index) => (
                            <Button key={index} onClick={() => navigate(href)} selected={href === pathname}>
                                {icon}
                                {label}
                            </Button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

function Button({ selected, className, ...props }: { selected: boolean } & React.ComponentProps<"button">) {
    return (
        <button
            className={cn(
                "inline-flex items-center gap-2 whitespace-nowrap py-2 text-sm font-medium rounded transition-colors",
                selected ? "border-l-4 border-primary bg-primary/10 px-2" : "px-3 hover:bg-primary/10",
                className,
            )}
            {...props}
        />
    );
}
