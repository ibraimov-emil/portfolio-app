import React from 'react'
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "../../../lib/utils";

const skillWidths = [
    ['w-16', 'w-20', 'w-14', 'w-24', 'w-16'],
    ['w-20', 'w-16', 'w-24', 'w-14'],
    ['w-14', 'w-20', 'w-16']
];

export const FilterSkeleton: React.FC = () => {
    return (
        <div className={cn('flex', 'flex-col', 'gap-x-4', 'gap-y-5', 'mt-5')}>
            {skillWidths.map((group, groupIndex) => (
                <div key={groupIndex}>
                    <Skeleton className={cn('h-6', 'w-28', 'mb-4', 'bg-white')} />
                    <div className={cn('flex', 'gap-x-4', 'gap-y-5', 'flex-wrap')}>
                        {group.map((widthClass, itemIndex) => (
                            <div key={itemIndex} className={cn('flex', 'items-center', 'space-x-2')}>
                                <Skeleton className={cn('rounded-[8px]', 'w-6', 'h-6', 'bg-white')} />
                                <Skeleton className={`h-4 ${widthClass} bg-white`} />
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    )
}

export default FilterSkeleton

