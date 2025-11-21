'use client';

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const HappinessBar = ({ percentage }: { percentage: number }) => {
    const getColor = (p: number) => {
        if (p < 50) return 'bg-red-500';
        if (p < 80) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    return (
        <Progress 
            value={percentage} 
            className="h-2"
            indicatorClassName={cn("transition-colors duration-500", getColor(percentage))} 
        />
    );
};
