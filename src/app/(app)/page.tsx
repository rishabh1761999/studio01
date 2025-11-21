'use client';

import { ProjectCard } from "@/components/dashboard/project-card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle } from "lucide-react";
import { useEffect, useState } from "react";

// Dummy data for now. In a real app, this would come from a database.
const initialProjects = [
  {
    id: '1',
    project_number: "PROJ-001",
    name: "Redesign 'Cosmo' App",
    priority: "High" as const,
    completedActivities: 7,
    totalActivities: 10,
    clientHappiness: 95,
  },
  {
    id: '2',
    project_number: "PROJ-002",
    name: "E-commerce Platform Migration",
    priority: "High" as const,
    completedActivities: 25,
    totalActivities: 30,
    clientHappiness: 88,
  },
  {
    id: '3',
    project_number: "PROJ-003",
    name: "Internal HR Portal",
    priority: "Medium" as const,
    completedActivities: 12,
    totalActivities: 15,
    clientHappiness: 92,
  },
  {
    id: '4',
    project_number: "PROJ-004",
    name: "Q3 Marketing Campaign",
    priority: "Low" as const,
    completedActivities: 5,
    totalActivities: 20,
    clientHappiness: 75,
  },
];

type Project = (typeof initialProjects)[0];

export default function DashboardPage() {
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
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              An overview of your active projects.
            </p>
          </div>
          <Button>
            <PlusCircle className="mr-2" />
            New Project
          </Button>
        </div>
        <p>Loading projects...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            An overview of your active projects.
          </p>
        </div>
        <Button>
          <PlusCircle className="mr-2" />
          New Project
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-muted-foreground">Sort by:</span>
        <Select defaultValue="priority">
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Sort projects" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="priority">Priority</SelectItem>
            <SelectItem value="project-number">Project Number</SelectItem>
            <SelectItem value="client-happiness">Client Happiness</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </div>
  );
}
