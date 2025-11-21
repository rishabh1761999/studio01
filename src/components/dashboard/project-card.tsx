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
import { MoreVertical, FileSpreadsheet, FileText } from "lucide-react";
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
  clientHappiness: number;
};

const priorityVariant: Record<Project['priority'], 'secondary' | 'default' | 'destructive'> = {
  'Low': 'secondary',
  'Medium': 'default',
  'High': 'destructive',
}

export function ProjectCard({ project }: { project: Project }) {
  const progress = project.totalActivities > 0 ? (project.completedActivities / project.totalActivities) * 100 : 0;

  return (
    <Card className="flex flex-col hover:shadow-lg transition-shadow duration-300">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div className="flex-1 mr-4">
                <CardTitle className="text-lg leading-tight">{project.name}</CardTitle>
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
                        <FileSpreadsheet className="mr-2 h-4 w-4" />
                        <span>Fill Timesheet</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                        <FileText className="mr-2 h-4 w-4" />
                        <span>View Hours Summary</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
        
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <div>
          <div className="flex justify-between text-sm text-muted-foreground mb-1">
            <span>Progress</span>
            <span>{project.completedActivities} / {project.totalActivities}</span>
          </div>
          <Progress value={progress} aria-label={`${progress.toFixed(0)}% complete`}/>
        </div>
        <div>
            <span className="text-sm text-muted-foreground mb-1 block">Client Happiness</span>
            <div className="flex items-center gap-2">
                <Progress value={project.clientHappiness} className="h-2" aria-label={`Client happiness is ${project.clientHappiness}%`}/>
                <span className="text-sm font-semibold">{project.clientHappiness}%</span>
            </div>
        </div>
      </CardContent>
      <CardFooter>
        <Badge variant={priorityVariant[project.priority]}>{project.priority} Priority</Badge>
      </CardFooter>
    </Card>
  );
}
