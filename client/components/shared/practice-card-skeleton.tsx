import React from 'react'
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const PracticeCardSkeleton: React.FC = () => {
    return (
        <Card className="h-full flex flex-col overflow-hidden">
            <Skeleton className="w-full h-48 rounded-t-lg rounded-b-none" />
            <CardHeader>
                <Skeleton className="h-6 w-2/3" />
            </CardHeader>
            <CardContent className="h-full flex flex-col justify-between">
                <div className="space-y-2 mb-auto">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    <Skeleton className="h-6 w-16 rounded-md" />
                    <Skeleton className="h-6 w-20 rounded-md" />
                    <Skeleton className="h-6 w-14 rounded-md" />
                </div>
            </CardContent>
            <CardFooter>
                <Skeleton className="h-4 w-28" />
            </CardFooter>
        </Card>
    )
}

export const PracticeGroupSkeleton: React.FC = () => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {Array.from({ length: 6 }).map((_, index) => (
                <PracticeCardSkeleton key={index} />
            ))}
        </div>
    )
}

export default PracticeCardSkeleton

