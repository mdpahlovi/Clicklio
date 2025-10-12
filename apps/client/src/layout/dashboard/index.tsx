import { MenuIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import * as Layout from "@/layout/dashboard/layout";
import Navigation from "@/layout/dashboard/navigation";
import { Outlet } from "react-router-dom";

export default function DashboardLayout() {
    return (
        <Sheet>
            <Layout.Header>
                <Logo className="hidden lg:inline-block" />

                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden">
                        <MenuIcon />
                    </Button>
                </SheetTrigger>

                <AuthDropdown />
            </Layout.Header>
            <Layout.Root>
                <Layout.SideNav>
                    <Navigation />
                </Layout.SideNav>
                <div className="flex-1 overflow-hidden">
                    <Outlet />
                </div>
            </Layout.Root>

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
