import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { MoreVertical, AlertCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "../ui/button";

type Project = {
  project_number: string;
  name: string;
  priority: "Low" | "Medium" | "High";
  completedActivities: number;
  totalActivities: number;
  overdueActivities: number;
  clientHappiness: number;
};

const priorityClasses: Record<Project['priority'], string> = {
  'Low': 'bg-green-100 text-green-800',
  'Medium': 'bg-yellow-100 text-yellow-800',
  'High': 'bg-red-100 text-red-800',
}

export function ProjectCard({ project }: { project: Project }) {
  const progress = project.totalActivities > 0 ? (project.completedActivities / project.totalActivities) * 100 : 0;

  return (
    <Card className="flex flex-col hover:shadow-lg transition-shadow duration-300 max-w-sm">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
            <div className="flex-1 mr-4">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg leading-tight">{project.name}</CardTitle>
                  <Badge className={`${priorityClasses[project.priority]} border-none`}>{project.priority}</Badge>
                </div>
                <CardDescription>{project.project_number}</CardDescription>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                        <MoreVertical className="h-4 w-4" />
                        <span className="sr-only">Project options</span>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                        <span>Edit Project</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                        <span>View Details</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
        
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        {project.overdueActivities > 0 && (
            <div className="flex items-center text-red-500 text-sm">
                <AlertCircle className="w-4 h-4 mr-1.5" />
                <span>{project.overdueActivities} overdue activities</span>
            </div>
        )}
        <div>
          <div className="flex justify-between text-sm text-muted-foreground mb-1">
            <span>Progress</span>
            <span>{progress.toFixed(0)}%</span>
          </div>
          <Progress value={progress} aria-label={`${progress.toFixed(0)}% complete`}/>
           <div className="text-xs text-muted-foreground mt-1">
              {project.completedActivities} of {project.totalActivities} activities completed
            </div>
        </div>
        <div>
            <span className="text-sm text-muted-foreground mb-1 block">Client Happiness</span>
            <div className="flex items-center gap-2">
                <Progress value={project.clientHappiness} className="h-2" aria-label={`Client happiness is ${project.clientHappiness}%`} indicatorClassName="bg-green-500" />
                <span className="text-sm font-semibold">{project.clientHappiness}%</span>
            </div>
             <div className="text-xs text-muted-foreground mt-1">
                Based on on-time delivery of completed tasks.
            </div>
        </div>
      </CardContent>
      <CardFooter>
      </CardFooter>
    </Card>
  );
}
