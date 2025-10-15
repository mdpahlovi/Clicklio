import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const RoomSkeletonCard = () => {
    return (
        <Card>
            <Skeleton className="w-full aspect-video" />
            <CardContent className="p-3">
                <div className="space-y-3">
                    <Skeleton className="h-5 w-4/5" />
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <div className="flex -space-x-2">
                                {[...Array(3)].map((_, i) => (
                                    <Skeleton key={i} className="w-8 h-8 rounded-full" />
                                ))}
                            </div>
                            <Skeleton className="h-4 w-16" />
                        </div>
                        <Skeleton className="h-4 w-20" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default function RoomSkeleton({ count = 6 }: { count?: number }) {
    return (
        <div className="flex-1">
            <div className="flex items-center justify-between p-4">
                <h4>Total Room (6)</h4>
                <Button>
                    <PlusIcon />
                    Create Room
                </Button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 px-4">
                {[...Array(count)].map((_, index) => (
                    <RoomSkeletonCard key={index} />
                ))}
            </div>
        </div>
    );
}
