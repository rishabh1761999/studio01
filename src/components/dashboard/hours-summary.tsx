'use client';

import { Project } from "@/lib/types";

export const HoursSummary = ({ project }: { project: Project | null }) => {
    if (!project) return null;

    const totalActualHours = project.timeLogs?.reduce((sum, log) => sum + log.hours, 0) || 0;
    
    // Placeholder for projected hours
    const totalProjectedHours = project.activities.length * 8;

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Projected Hours:</span>
                <span className="font-bold">{totalProjectedHours.toFixed(1)}</span>
            </div>
            <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Actual Hours Logged:</span>
                <span className="font-bold">{totalActualHours.toFixed(1)}</span>
            </div>
            <div className="flex justify-between items-center text-lg font-semibold">
                <span>Variance:</span>
                <span className={totalActualHours > totalProjectedHours ? 'text-destructive' : 'text-green-600'}>
                    {(totalActualHours - totalProjectedHours).toFixed(1)} hours
                </span>
            </div>
        </div>
    );
};
