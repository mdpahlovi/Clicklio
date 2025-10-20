import { Link, Outlet, createFileRoute, redirect, useLocation } from "@tanstack/react-router";
import { CanvasFillIcon, FolderFillIcon, MenuIcon, SettingFillIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/utils/utils";

export const Route = createFileRoute("/__dashboard")({
    beforeLoad: ({ context }) => {
        if (!context.user) {
            throw redirect({ to: "/signin" });
        } else if (!context.user.emailVerified) {
            throw redirect({ to: "/verify-email", search: { user: context.user.email, type: "signup" } });
        } else {
            return context;
        }
    },
    component: DashboardLayout,
});

export default function DashboardLayout() {
    const { user } = Route.useRouteContext();

    return (
        <Sheet>
            <Header>
                <Logo className="hidden lg:inline-block" />

                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden">
                        <MenuIcon />
                    </Button>
                </SheetTrigger>

                <AuthDropdown user={user} />
            </Header>
            <Root>
                <SideNav>
                    <Navigation />
                </SideNav>
                <Outlet />
            </Root>

            {/* Mobile SideBar */}
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>
                        <Logo />
                    </SheetTitle>
                </SheetHeader>
                <div className="px-4">
                    <Navigation />
                </div>
            </SheetContent>
        </Sheet>
    );
}

function Root({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background flex h-[calc(100dvh-64px)]", className)} {...props} />;
}

function Header({ className, ...props }: React.ComponentProps<"header">) {
    return <header className={cn("bg-background flex items-center justify-between gap-4 px-4 h-16 border-b", className)} {...props} />;
}

function SideNav({ className, ...props }: React.ComponentProps<"aside">) {
    return <aside className={cn("hidden lg:block p-4 border-r border-b w-72", className)} {...props} />;
}

const navItems = [
    {
        type: "Browse",
        children: [{ href: "/rooms" as const, label: "Rooms", icon: <FolderFillIcon /> }],
    },
    {
        type: "Navigation",
        children: [
            { href: "/setting" as const, label: "Setting", icon: <SettingFillIcon /> },
            { href: "/" as const, label: "Back To Canvas", icon: <CanvasFillIcon /> },
        ],
    },
];

function Navigation() {
    const { pathname } = useLocation();

    return (
        <div className="grid gap-4">
            {navItems.map(({ type, children }, idx) => (
                <div key={idx} className="grid gap-2">
                    <h6 className="pl-3 text-xs text-muted-foreground uppercase">{type}</h6>
                    <div className="grid gap-2">
                        {children.map(({ href, icon, label }, index) => (
                            <Link key={index} to={href} className="text-foreground no-underline">
                                <NavLink selected={href === pathname}>
                                    {icon}
                                    {label}
                                </NavLink>
                            </Link>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

function NavLink({ selected, className, ...props }: { selected: boolean } & React.ComponentProps<"button">) {
    return (
        <button
            className={cn(
                "w-full flex items-center gap-2 whitespace-nowrap py-2 text-sm text-foreground no-underline font-medium rounded transition-colors",
                selected ? "border-l-4 border-primary bg-primary/10 px-2" : "px-3 hover:bg-primary/10",
                className
            )}
            {...props}
        />
    );
}
