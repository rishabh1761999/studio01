
'use client';

import React, { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { AlertCircle, MoreVertical, Clock, PieChart } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { isAfter, isBefore, isEqual } from 'date-fns';
import { type Project, type Priority, type TimeLog, type Activity } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { differenceInDays } from 'date-fns';
import { HappinessBar } from './happiness-bar';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { TimesheetForm } from './timesheet-form';
import { HoursSummary } from './hours-summary';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getFirestore, setDoc, doc } from 'firebase/firestore';
import { useAuth } from '@/components/auth/auth-provider';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';

function sanitizeDataForFirestore(data: any): any {
  if (data === undefined) {
    return null;
  }
  if (Array.isArray(data)) {
    return data.map(item => sanitizeDataForFirestore(item));
  }
  if (data !== null && typeof data === 'object' && !(data instanceof Date) && typeof data.toDate !== 'function') {
    const newData: { [key: string]: any } = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const value = data[key];
        // Keep the value if it's not undefined, otherwise it will be omitted.
        // Or convert undefined to null if you prefer
        if (value !== undefined) {
          newData[key] = sanitizeDataForFirestore(value);
        } else {
          newData[key] = null;
        }
      }
    }
    return newData;
  }
  return data;
}

// This is a mock DB call
const db = {
    saveProject: async (project: Project) => {
        const firestore = getFirestore();
        const cleanProject = sanitizeDataForFirestore(project);
        await setDoc(doc(firestore, 'projects', project.id), cleanProject, { merge: true });
    }
}

const getPriorityBadgeVariant = (priority: Priority) => {
    switch (priority) {
        case 'High': return 'destructive';
        case 'Medium': return 'secondary';
        case 'Low': return 'outline';
        default: return 'outline';
    }
};

export const DashboardContent = ({ projects, onProjectClick, onSortChange, sortBy, sortDirection, onProjectUpdate }: { 
    projects: Project[]; 
    onProjectClick: (id: string) => void;
    onSortChange: (field: keyof Project | 'priority', direction: 'asc' | 'desc') => void;
    sortBy: keyof Project | 'priority';
    sortDirection: 'asc' | 'desc';
    onProjectUpdate: () => void;
}) => {
    const { toast } = useToast();
    const [overdueProject, setOverdueProject] = useState<Project | null>(null);
    const [timesheetProject, setTimesheetProject] = useState<Project | null>(null);
    const [summaryProject, setSummaryProject] = useState<Project | null>(null);
    const { user } = useAuth();
    
    const [overBudgetLog, setOverBudgetLog] = useState<{
        projectId: string;
        log: Omit<TimeLog, 'id' | 'userId'>;
    } | null>(null);


    const sortedProjects = useMemo(() => {
        const priorityOrder: Record<string, number> = { 'High': 1, 'Medium': 2, 'Low': 3 };
        return [...projects].sort((a, b) => {
            let valA, valB;
            if (sortBy === 'priority') {
                valA = priorityOrder[a.priority || 'Medium'];
                valB = priorityOrder[b.priority || 'Medium'];
            } else {
                valA = a[sortBy as keyof Project];
                valB = b[sortBy as keyof Project];
            }

            let comparison = 0;
            if (valA > valB) {
                comparison = 1;
            } else if (valA < valB) {
                comparison = -1;
            }
            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }, [projects, sortBy, sortDirection]);

    const saveTimeLog = async (projectId: string, log: Omit<TimeLog, 'id' | 'userId'>, reason?: string) => {
        if (!user) return;
        
        const project = projects.find(p => p.id === projectId);
        if (!project) return;
        
        const newTimeLog: TimeLog = {
            ...log,
            id: crypto.randomUUID(),
            userId: user.id,
            overBudgetReason: reason,
        };

        const updatedTimeLogs = [...(project.timeLogs || []), newTimeLog];
        const updatedProject = { ...project, timeLogs: updatedTimeLogs };

        try {
            await db.saveProject(updatedProject);
            toast({ title: "Timesheet updated!" });
            onProjectUpdate();
        } catch (error) {
            console.error("Failed to save time log:", error);
            toast({ variant: 'destructive', title: "Error saving timesheet" });
        }
    };


    const handleSaveTimeLog = async (projectId: string, timeLog: Omit<TimeLog, 'id' | 'userId'>) => {
        const project = projects.find(p => p.id === projectId);
        const activity = project?.activities.find(a => a.id === timeLog.activityId);

        if (project && activity && activity.allottedHours) {
            const loggedHoursForActivity = project.timeLogs
                ?.filter(log => log.activityId === timeLog.activityId)
                .reduce((sum, log) => sum + log.hours, 0) || 0;
            
            if (loggedHoursForActivity + timeLog.hours > activity.allottedHours) {
                setOverBudgetLog({ projectId, log: timeLog });
                return;
            }
        }
        
        await saveTimeLog(projectId, timeLog);
        setTimesheetProject(null);
    };

    const handleSaveOverBudgetReason = async (reason: string) => {
        if (!overBudgetLog) return;
        await saveTimeLog(overBudgetLog.projectId, overBudgetLog.log, reason);
        setOverBudgetLog(null);
        setTimesheetProject(null);
    };


    if (projects.length === 0) {
        return (
            <div className="text-center text-muted-foreground p-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Welcome to your Project Planner!</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p>You don't have any projects yet.</p>
                        <p className="mt-2">Click on the "Projects" tab to add your first project.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <>
        <Dialog open={!!overdueProject} onOpenChange={(isOpen) => !isOpen && setOverdueProject(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Overdue Activities for {overdueProject?.projectNumber}</DialogTitle>
                </DialogHeader>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Activity</TableHead>
                            <TableHead>Days Overdue</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {overdueProject?.activities
                            .filter(a => a.status !== 'DONE' && a.currentDueDate && isBefore(new Date(a.currentDueDate), new Date()))
                            .map(a => (
                                <TableRow key={a.id}>
                                    <TableCell>{a.name}</TableCell>
                                    <TableCell>{differenceInDays(new Date(), new Date(a.currentDueDate!))}</TableCell>
                                </TableRow>
                            ))
                        }
                    </TableBody>
                </Table>
            </DialogContent>
        </Dialog>

        <Dialog open={!!timesheetProject} onOpenChange={(isOpen) => !isOpen && setTimesheetProject(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Fill Timesheet for {timesheetProject?.projectNumber}</DialogTitle>
                    <DialogDescription>Log the hours you've worked on this project.</DialogDescription>
                </DialogHeader>
                <TimesheetForm 
                    project={timesheetProject}
                    onSave={(log) => handleSaveTimeLog(timesheetProject!.id, log)}
                    onCancel={() => setTimesheetProject(null)}
                />
            </DialogContent>
        </Dialog>
        
        <Dialog open={!!overBudgetLog} onOpenChange={(isOpen) => !isOpen && setOverBudgetLog(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reason for Exceeding Time Budget</DialogTitle>
                    <DialogDescription>You are logging more hours than allotted. Please provide a reason.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <Label htmlFor="over-budget-reason">Reason</Label>
                    <Textarea 
                        id="over-budget-reason" 
                        onBlur={(e) => handleSaveOverBudgetReason(e.target.value)}
                    />
                </div>
                 <Button onClick={() => handleSaveOverBudgetReason((document.getElementById('over-budget-reason') as HTMLTextAreaElement).value)}>Save Reason</Button>
            </DialogContent>
        </Dialog>

        <Dialog open={!!summaryProject} onOpenChange={(isOpen) => !isOpen && setSummaryProject(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Hours Summary for {summaryProject?.projectNumber}</DialogTitle>
                    <DialogDescription>A comparison of projected vs. actual hours logged.</DialogDescription>
                </DialogHeader>
                {summaryProject && <HoursSummary project={summaryProject} />}
            </DialogContent>
        </Dialog>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {sortedProjects.map(project => {
                const totalActivities = project.activities.length;
                const completedActivities = project.activities.filter(a => a.status === 'DONE');
                const progress = totalActivities > 0 ? (completedActivities.length / totalActivities) * 100 : 0;
                
                const onTimeActivities = completedActivities.filter(a => {
                    const actual = a.actualDate ? new Date(a.actualDate) : null;
                    const expected = a.currentDueDate ? new Date(a.currentDueDate) : null;
                    return actual && expected && (isBefore(actual, expected) || isEqual(actual, expected));
                }).length;
                
                const onTimePercentage = completedActivities.length > 0 ? (onTimeActivities / completedActivities.length) * 100 : 100;
                const hasCompletedActivities = completedActivities.length > 0;
                const isFutureProject = project.activities.every(a => a.currentDueDate && isAfter(new Date(a.currentDueDate), new Date()));
                const showHappiness = hasCompletedActivities && !isFutureProject;

                const overdueActivities = project.activities.filter(a => a.status !== 'DONE' && a.currentDueDate && isBefore(new Date(a.currentDueDate), new Date()));

                return (
                    <Card key={project.id} className="flex flex-col group transition-all hover:shadow-lg hover:-translate-y-1 bg-gradient-to-br from-card to-background/30">
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div className="cursor-pointer flex-1 min-w-0" onClick={() => onProjectClick(project.id)}>
                                    <CardTitle className="truncate group-hover:text-primary transition-colors">{project.description}</CardTitle>
                                    <CardDescription>{project.projectNumber}</CardDescription>
                                </div>
                                <div className="flex items-center gap-2 ml-4">
                                    <Badge variant={getPriorityBadgeVariant(project.priority || 'Medium')}>{project.priority || 'Medium'}</Badge>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()} className="h-8 w-8">
                                                <MoreVertical className="h-5 w-5" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                            <DropdownMenuItem onSelect={() => setTimesheetProject(project)}>
                                                <Clock className="mr-2 h-4 w-4" />
                                                Fill Timesheet
                                            </DropdownMenuItem>
                                            {user?.permissions?.canViewFinancials && (
                                                <DropdownMenuItem onSelect={() => setSummaryProject(project)}>
                                                    <PieChart className="mr-2 h-4 w-4" />
                                                    View Hours
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                             {overdueActivities.length > 0 && (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                             <Button variant="link" size="sm" className="text-destructive px-0 h-auto flex items-center gap-1" onClick={(e) => { e.stopPropagation(); setOverdueProject(project);}}>
                                                <AlertCircle className="h-4 w-4" />
                                                <span>{overdueActivities.length} overdue activities</span>
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Click to see details</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </CardHeader>
                        <CardContent className="space-y-4 flex-grow cursor-pointer" onClick={() => onProjectClick(project.id)}>
                            <div>
                                <div className="flex justify-between items-center text-sm text-muted-foreground mb-2">
                                    <span>Progress</span>
                                    <span>{Math.round(progress)}%</span>
                                </div>
                                <Progress value={progress} />
                                <div className="text-xs text-muted-foreground mt-1">
                                    {completedActivities.length} of {totalActivities} activities completed
                                </div>
                            </div>
                             {showHappiness && (
                                <div>
                                    <div className="flex justify-between items-center text-sm text-muted-foreground mb-2">
                                        <span>Client Happiness</span>
                                        <span>{Math.round(onTimePercentage)}%</span>
                                    </div>
                                    <HappinessBar percentage={onTimePercentage} />
                                    <p className="text-xs text-muted-foreground mt-1">
                                        Based on on-time delivery of completed tasks.
                                    </p>
                                </div>
                             )}
                        </CardContent>
                    </Card>
                );
            })}
        </div>
        </>
    );
};

    