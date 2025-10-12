import { Link } from "react-router-dom";

export function Logo({ size = 36, className }: { size?: number; className?: string }) {
    return (
        <Link to="/" className={className}>
            <img src="/logo.png" alt="Logo" width={size} height={size} />
        </Link>
    );
}
