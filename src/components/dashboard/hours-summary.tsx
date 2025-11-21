
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Project, TimeLog, User } from "@/lib/types";
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { db } from '@/lib/db';

const toDate = (timestamp: any): Date | undefined => {
    if (!timestamp) return undefined;
    if (timestamp instanceof Date) return timestamp;
    if (timestamp.toDate) return timestamp.toDate();
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000);
    return new Date(timestamp);
}

export const HoursSummary = ({ project }: { project: Project }) => {
    const [users, setUsers] = useState<User[]>([]);

    useEffect(() => {
        const fetchUsers = async () => {
            const userList = await db.getAllUsers();
            setUsers(userList);
        };
        fetchUsers();
    }, []);

    const userMap = useMemo(() => {
        return users.reduce((acc, user) => {
            acc[user.id] = user.username;
            return acc;
        }, {} as Record<string, string>);
    }, [users]);

    const activityMap = useMemo(() => {
        return project.activities.reduce((acc, activity) => {
            acc[activity.id] = activity.name;
            return acc;
        }, {} as Record<string, string>);
    }, [project.activities]);

    const totalActualHours = project.timeLogs?.reduce((sum, log) => sum + log.hours, 0) || 0;
    
    const totalProjectedHours = project.projectedHours || 0;

    const sortedTimeLogs = useMemo(() => {
        return [...(project.timeLogs || [])].sort((a, b) => {
            const dateA = toDate(a.date);
            const dateB = toDate(b.date);
            if (!dateA || !dateB) return 0;
            return dateB.getTime() - dateA.getTime();
        });
    }, [project.timeLogs]);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="flex justify-between items-center border p-3 rounded-md">
                    <span className="text-muted-foreground">Projected Hours:</span>
                    <span className="font-bold text-lg">{totalProjectedHours.toFixed(1)}</span>
                </div>
                <div className="flex justify-between items-center border p-3 rounded-md">
                    <span className="text-muted-foreground">Actual Hours Logged:</span>
                    <span className="font-bold text-lg">{totalActualHours.toFixed(1)}</span>
                </div>
            </div>
            
            <div className="flex justify-between items-center text-lg font-semibold border p-3 rounded-md">
                <span>Variance:</span>
                <span className={totalActualHours > totalProjectedHours ? 'text-destructive' : 'text-green-600'}>
                    {(totalActualHours - totalProjectedHours).toFixed(1)} hours
                </span>
            </div>

            <h4 className="font-semibold pt-4">Time Log History</h4>
             <div className="border rounded-md max-h-64 overflow-y-auto">
                <Table>
                    <TableHeader className="sticky top-0 bg-background">
                        <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Activity</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Hours</TableHead>
                            <TableHead>Description</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedTimeLogs.length > 0 ? sortedTimeLogs.map(log => (
                            <TableRow key={log.id}>
                                <TableCell className="font-medium">{userMap[log.userId] || 'Unknown User'}</TableCell>
                                <TableCell>{activityMap[log.activityId] || 'General'}</TableCell>
                                <TableCell>{format(toDate(log.date)!, 'dd MMM yyyy')}</TableCell>
                                <TableCell className="text-right">{log.hours.toFixed(1)}</TableCell>
                                <TableCell>{log.description}</TableCell>
                            </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center text-muted-foreground">
                                    No time has been logged for this project yet.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
};
