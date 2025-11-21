'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Project, TimeLog, User } from "@/lib/types";
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';

const db = {
    getAllUsers: async (): Promise<User[]> => {
        const firestore = getFirestore();
        const usersCol = collection(firestore, 'users');
        const userSnapshot = await getDocs(usersCol);
        return userSnapshot.docs.map(doc => doc.data() as User);
    },
};

export const HoursSummary = ({ project }: { project: Project | null }) => {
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
    
    if (!project) return null;

    const totalActualHours = project.timeLogs?.reduce((sum, log) => sum + log.hours, 0) || 0;
    
    const totalProjectedHours = project.projectedHours || 0;

    const sortedTimeLogs = useMemo(() => {
        return [...(project.timeLogs || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Hours</TableHead>
                            <TableHead>Description</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedTimeLogs.length > 0 ? sortedTimeLogs.map(log => (
                            <TableRow key={log.id}>
                                <TableCell className="font-medium">{userMap[log.userId] || 'Unknown User'}</TableCell>
                                <TableCell>{format(new Date(log.date), 'dd MMM yyyy')}</TableCell>
                                <TableCell className="text-right">{log.hours.toFixed(1)}</TableCell>
                                <TableCell>{log.description}</TableCell>
                            </TableRow>
                        )) : (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center text-muted-foreground">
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
