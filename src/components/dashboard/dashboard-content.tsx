'use client';

import { ProjectCard } from "@/components/dashboard/project-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import React, { useEffect, useMemo, useState } from "react";
import { type Project } from '@/lib/types';
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { TimesheetForm } from "./timesheet-form";
import { HoursSummary } from "./hours-summary";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

// Dummy data for now. In a real app, this would come from a database.
const initialProjects: Project[] = [
  {
    id: '1',
    projectNumber: "ED252631",
    name: "3 Ta...",
    priority: "Medium",
    activities: [
      { id: 'a1', name: 'Activity 1', status: 'DONE', currentDueDate: new Date('2024-07-01'), actualDate: new Date('2024-06-30') },
      { id: 'a2', name: 'Activity 2', status: 'In Progress', currentDueDate: new Date('2024-08-01') },
      { id: 'a3', name: 'Activity 3', status: 'To Do', currentDueDate: new Date('2024-08-15') },
      { id: 'a4', name: 'Activity 4', status: 'To Do', currentDueDate: new Date('2024-07-10') }, // overdue
      { id: 'a5', name: 'Activity 5', status: 'DONE', currentDueDate: new Date('2024-07-15'), actualDate: new Date('2024-07-16') },
    ],
    timeLogs: [],
    description: "3 Ta...",
    clientName: "Client A",
    status: "In Progress"
  },
];


export function DashboardContent({ userEmail }: { userEmail: string }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState<keyof Project | 'priority'>('priority');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [timesheetProject, setTimesheetProject] = useState<Project | null>(null);
  const [summaryProject, setSummaryProject] = useState<Project | null>(null);
  const { toast } = useToast();
  
  const onProjectUpdate = () => {
    // This function will re-fetch data in the future
    const storedProjects = localStorage.getItem("projects");
    if (storedProjects) {
        setProjects(JSON.parse(storedProjects));
    }
  };

  useEffect(() => {
    try {
      const storedProjects = localStorage.getItem("projects");
      if (storedProjects) {
        setProjects(JSON.parse(storedProjects));
      } else {
        localStorage.setItem("projects", JSON.stringify(initialProjects));
        setProjects(initialProjects);
      }
    } catch (error) {
      console.error("Failed to access local storage or parse projects:", error);
      setProjects(initialProjects);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const sortedProjects = useMemo(() => {
    const priorityOrder: Record<Project['priority'], number> = { 'High': 1, 'Medium': 2, 'Low': 3 };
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

  const handleSaveTimeLog = async (projectId: string, timeLog: any) => {
      const project = projects.find(p => p.id === projectId);
      if (!project) return;
      
      const newTimeLog = {
          ...timeLog,
          id: crypto.randomUUID(),
          userId: 'mock-user-id',
      };

      const updatedTimeLogs = [...(project.timeLogs || []), newTimeLog];
      const updatedProject = { ...project, timeLogs: updatedTimeLogs };

      const updatedProjects = projects.map(p => p.id === projectId ? updatedProject : p);
      localStorage.setItem("projects", JSON.stringify(updatedProjects));
      setProjects(updatedProjects);
      
      toast({ title: "Timesheet updated!" });
      setTimesheetProject(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <p>Loading projects...</p>
      </div>
    );
  }

  return (
    <>
      <Dialog open={!!timesheetProject} onOpenChange={(isOpen) => !isOpen && setTimesheetProject(null)}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Fill Timesheet for {timesheetProject?.projectNumber}</DialogTitle>
                  <DialogDescription>Log the hours you've worked on this project.</DialogDescription>
              </DialogHeader>
              <TimesheetForm 
                  onSave={(log) => handleSaveTimeLog(timesheetProject!.id, log)}
                  onCancel={() => setTimesheetProject(null)}
              />
          </DialogContent>
      </Dialog>
      
      <Dialog open={!!summaryProject} onOpenChange={(isOpen) => !isOpen && setSummaryProject(null)}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>Hours Summary for {summaryProject?.projectNumber}</DialogTitle>
                  <DialogDescription>A comparison of projected vs. actual hours logged.</DialogDescription>
              </DialogHeader>
              <HoursSummary project={summaryProject} />
          </DialogContent>
      </Dialog>

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Welcome Back,</h1>
            <p className="text-2xl font-bold text-muted-foreground">{userEmail}!</p>
            <p className="text-muted-foreground mt-2">
              Here's a quick overview of your projects.
            </p>
          </div>
          <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-muted-foreground">Sort by:</span>
              <Select value={sortBy} onValueChange={(value) => setSortBy(value as keyof Project)}>
                <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Sort projects" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="priority">Priority</SelectItem>
                    <SelectItem value="projectNumber">Project Number</SelectItem>
                </SelectContent>
              </Select>
              <Select value={sortDirection} onValueChange={(value) => setSortDirection(value as 'asc' | 'desc')}>
                <SelectTrigger className="w-[140px]">
                    <SelectValue placeholder="Order" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="asc">Ascending</SelectItem>
                    <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>
          </div>
        </div>

        {projects.length === 0 ? (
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
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {sortedProjects.map((project) => (
              <ProjectCard 
                key={project.id} 
                project={project}
                onTimesheetClick={() => setTimesheetProject(project)}
                onSummaryClick={() => setSummaryProject(project)}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
