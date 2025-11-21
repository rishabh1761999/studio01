'use client';

import { ProjectCard } from "@/components/dashboard/project-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useState } from "react";

// Dummy data for now. In a real app, this would come from a database.
const initialProjects = [
  {
    id: '1',
    project_number: "ED252631",
    name: "3 Ta...",
    priority: "Medium" as const,
    completedActivities: 1,
    totalActivities: 5,
    overdueActivities: 4,
    clientHappiness: 100,
  },
];

type Project = (typeof initialProjects)[0];

export function DashboardContent({ userEmail }: { userEmail: string }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
      // Fallback to initial data if local storage fails
      setProjects(initialProjects);
    } finally {
      setIsLoading(false);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <p>Loading projects...</p>
      </div>
    );
  }

  return (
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
            <Select defaultValue="priority">
            <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Sort projects" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="project-number">Project Number</SelectItem>
                <SelectItem value="client-happiness">Client Happiness</SelectItem>
            </SelectContent>
            </Select>
            <Select defaultValue="ascending">
            <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Order" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="ascending">Ascending</SelectItem>
                <SelectItem value="descending">Descending</SelectItem>
            </SelectContent>
            </Select>
      </div>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  );
}
