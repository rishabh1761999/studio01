'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { type Project } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Edit, PlusCircle, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DeleteConfirmationDialog } from '@/components/shared/delete-confirmation-dialog';
import { ProjectForm } from './project-form';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/auth/auth-provider';
import { getFirestore, deleteDoc, doc } from 'firebase/firestore';


// This is a mock DB call
const db = {
    deleteProject: async (projectId: string) => {
        const firestore = getFirestore();
        await deleteDoc(doc(firestore, 'projects', projectId));
    }
}

interface ProjectsTabContentProps {
    projects: Project[];
    isLoading: boolean;
    loadProjects: () => void;
}

export const ProjectsTabContent = ({ projects, isLoading, loadProjects }: ProjectsTabContentProps) => {
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedProject, setSelectedProject] = useState<Partial<Project> | null>(null);
    const { toast } = useToast();
    const router = useRouter();
    const { user } = useAuth();
    const canManageProjects = user?.permissions.canManageProjects;


    const handleAddNew = () => {
        if (!canManageProjects) {
            toast({ variant: 'destructive', title: 'Permission Denied' });
            return;
        }
        setSelectedProject(null);
        setIsFormOpen(true);
    };

    const handleEdit = (project: Project) => {
        if (!canManageProjects) {
            toast({ variant: 'destructive', title: 'Permission Denied' });
            return;
        }
        setSelectedProject(project);
        setIsFormOpen(true);
    };

    const handleDelete = async (projectId: string) => {
        if (!canManageProjects) {
            toast({ variant: 'destructive', title: 'Permission Denied' });
            return;
        }
        try {
            await db.deleteProject(projectId);
            toast({ title: 'Project deleted' });
            loadProjects();
        } catch (error) {
            console.error("Failed to delete project:", error);
            toast({ variant: 'destructive', title: 'Error deleting project' });
        }
    };
    
    const onFormSave = () => {
        setIsFormOpen(false);
        setSelectedProject(null);
        loadProjects();
    };

    const getStatusClass = (status?: string) => {
      switch (status?.toUpperCase()) {
        case 'ACTIVE':
        case 'IN PROGRESS':
          return 'bg-blue-500 text-white';
        case 'COMPLETED':
          return 'bg-green-500 text-white';
        case 'ON_HOLD':
          return 'bg-yellow-500 text-white';
        default:
          return 'bg-gray-500 text-white';
      }
    };


    return (
      <>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="text-muted-foreground">
              Manage all your ongoing and completed projects.
            </p>
          </div>
          {canManageProjects && (
              <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                  <DialogTrigger asChild>
                      <Button onClick={handleAddNew}><PlusCircle className="mr-2 h-4 w-4" /> Add Project</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                          <DialogTitle>{selectedProject ? 'Edit Project' : 'Add New Project'}</DialogTitle>
                          <DialogDescription>
                              {selectedProject ? 'Update the details of your existing project.' : 'Fill in the details to create a new project.'}
                          </DialogDescription>
                      </DialogHeader>
                      <ProjectForm 
                          project={selectedProject} 
                          onSave={onFormSave} 
                          onCancel={() => setIsFormOpen(false)}
                      />
                  </DialogContent>
              </Dialog>
          )}
        </div>
        <div className="mt-6">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Project No.</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Client</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center">Loading...</TableCell>
                        </TableRow>
                    ) : projects.length === 0 ? (
                            <TableRow>
                            <TableCell colSpan={5} className="text-center">No projects found.</TableCell>
                        </TableRow>
                    ) : (
                        projects.map((project) => (
                            <TableRow key={project.id} onClick={() => router.push(`/projects/${project.id}`)} className="cursor-pointer">
                                <TableCell>{project.projectNumber}</TableCell>
                                <TableCell>{project.description}</TableCell>
                                <TableCell>{project.clientName}</TableCell>
                                <TableCell><Badge className={cn('uppercase', getStatusClass(project.status))}>{project.status?.replace('_', ' ')}</Badge></TableCell>
                                <TableCell>
                                    {canManageProjects && (
                                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(project)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                                </AlertDialogTrigger>
                                                <DeleteConfirmationDialog onConfirm={() => handleDelete(project.id)} />
                                            </AlertDialog>
                                        </div>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
      </>
    );
};
