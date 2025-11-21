'use client';

import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { MoreVertical, AlertCircle, Clock, PieChart } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "../ui/button";
import { type Project, type Priority } from '@/lib/types';
import { isAfter, isBefore, isEqual, differenceInDays } from 'date-fns';
import { HappinessBar } from './happiness-bar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { useRouter } from 'next/navigation';

const priorityClasses: Record<Priority, string> = {
  'Low': 'bg-green-100 text-green-800 border-green-200',
  'Medium': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'High': 'bg-red-100 text-red-800 border-red-200',
};

const getPriorityBadgeVariant = (priority: Priority) => {
    switch (priority) {
        case 'High': return 'destructive';
        case 'Medium': return 'secondary';
        case 'Low': return 'outline';
        default: return 'outline';
    }
};

export function ProjectCard({ project, onTimesheetClick, onSummaryClick }: { project: Project; onTimesheetClick: () => void; onSummaryClick: () => void; }) {
  const router = useRouter();
  const [overdueProject, setOverdueProject] = useState<Project | null>(null);

  // Use a mock user with permissions for now
  const user = { permissions: { canViewFinancials: true } };

  const totalActivities = project.activities?.length || 0;
  const completedActivities = project.activities?.filter(a => a.status === 'DONE') || [];
  const progress = totalActivities > 0 ? (completedActivities.length / totalActivities) * 100 : 0;
  
  const onTimeActivities = completedActivities.filter(a => {
      const actual = a.actualDate ? new Date(a.actualDate) : null;
      const expected = a.currentDueDate ? new Date(a.currentDueDate) : null;
      return actual && expected && (isBefore(actual, expected) || isEqual(actual, expected));
  }).length;
  
  const onTimePercentage = completedActivities.length > 0 ? (onTimeActivities / completedActivities.length) * 100 : 100;
  const hasCompletedActivities = completedActivities.length > 0;
  const isFutureProject = project.activities?.every(a => isAfter(new Date(a.currentDueDate), new Date())) || false;
  const showHappiness = hasCompletedActivities && !isFutureProject;

  const overdueActivities = project.activities?.filter(a => a.status !== 'DONE' && isBefore(new Date(a.currentDueDate), new Date())) || [];

  const onProjectClick = (id: string) => {
      // For now, we don't have a project details page, so we'll just log it
      console.log(`Navigating to project ${id}`);
      // In the future: router.push(`/projects/${id}`);
  };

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
                          .filter(a => a.status !== 'DONE' && isBefore(new Date(a.currentDueDate), new Date()))
                          .map(a => (
                              <TableRow key={a.id}>
                                  <TableCell>{a.name}</TableCell>
                                  <TableCell>{differenceInDays(new Date(), new Date(a.currentDueDate))}</TableCell>
                              </TableRow>
                          ))
                      }
                  </TableBody>
              </Table>
          </DialogContent>
      </Dialog>

      <Card className="flex flex-col group transition-all hover:shadow-lg hover:-translate-y-1 bg-gradient-to-br from-card to-background/30">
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
                              <DropdownMenuItem onSelect={onTimesheetClick}>
                                  <Clock className="mr-2 h-4 w-4" />
                                  Fill Timesheet
                              </DropdownMenuItem>
                              {user?.permissions?.canViewFinancials && (
                                  <DropdownMenuItem onSelect={onSummaryClick}>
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
    </>
  );
}