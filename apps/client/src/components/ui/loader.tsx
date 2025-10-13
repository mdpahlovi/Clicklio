import { Spinner } from "@/components/ui/spinner";

export default function Loader() {
    return (
        <div className="w-screen h-screen flex justify-center items-center">
            <Spinner className="size-48 stroke-primary" />
        </div>
    );
}
