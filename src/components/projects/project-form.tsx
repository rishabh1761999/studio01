
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProjectSchema, type Project, type Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PlusCircle, Trash2 } from 'lucide-react';
import { Separator } from '../ui/separator';
import { useToast } from '@/hooks/use-toast';
import { DateField } from '../shared/date-field';
import { getFirestore, setDoc, doc, collection, getDocs } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '../auth/auth-provider';

const db = {
    saveProject: async (project: Project) => {
        const firestore = getFirestore();
        await setDoc(doc(firestore, 'projects', project.id), project, { merge: true });
    },
    getVendors: async (): Promise<Vendor[]> => {
        const firestore = getFirestore();
        const vendorsCol = collection(firestore, 'vendors');
        const vendorSnapshot = await getDocs(vendorsCol);
        return vendorSnapshot.docs.map(doc => doc.data() as Vendor);
    }
}


interface ProjectFormProps {
  project: Partial<Project> | null;
  onSave: () => void;
  onCancel: () => void;
}

export const ProjectForm = ({ project, onSave, onCancel }: ProjectFormProps) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const canManageProjectCore = user?.permissions.canManageProjectCore;
  const canViewFinancials = user?.permissions.canViewFinancials;
  const canManageActivities = user?.permissions.canManageActivities;

  useEffect(() => {
    const fetchVendors = async () => {
        const vendorList = await db.getVendors();
        setVendors(vendorList);
    };
    if (canManageProjectCore) {
      fetchVendors();
    }
  }, [canManageProjectCore]);

  const form = useForm<Project>({
    resolver: zodResolver(ProjectSchema),
    defaultValues: project?.id ? {
        ...project,
        startDate: project.startDate ? new Date(project.startDate) : new Date(),
        activities: (project.activities || []).map(a => ({...a, currentDueDate: new Date(a.currentDueDate)})),
        milestones: (project.milestones || []).map(m => ({...m}))
    } : {
      id: uuidv4(),
      projectNumber: `PROJ-${Math.floor(1000 + Math.random() * 9000)}`,
      name: "",
      description: '',
      clientName: '',
      startDate: new Date(),
      poNumber: '',
      poAmount: 0,
      projectedHours: 0,
      currency: 'INR',
      priority: 'Medium',
      status: 'ACTIVE',
      activities: [],
      milestones: [],
      timeLogs: [],
    },
  });

  const { fields: activityFields, append: appendActivity, remove: removeActivity } = useFieldArray({
    control: form.control,
    name: 'activities',
  });

  const { fields: milestoneFields, append: appendMilestone, remove: removeMilestone } = useFieldArray({
    control: form.control,
    name: 'milestones',
  });

  const watchedActivities = form.watch('activities');

  const onSubmit = async (data: Project) => {
    try {
        data.name = data.description.substring(0, 20) + '...';
        
        // Create a deep copy to avoid mutating the original form data
        const dataToSave = JSON.parse(JSON.stringify(data));

        // Convert Date objects back to ISO strings for Firestore
        if (dataToSave.startDate) {
            dataToSave.startDate = new Date(dataToSave.startDate).toISOString();
        }
        if (dataToSave.activities) {
            dataToSave.activities = dataToSave.activities.map((activity: any) => ({
                ...activity,
                currentDueDate: new Date(activity.currentDueDate).toISOString(),
                ...(activity.originalDueDate && { originalDueDate: new Date(activity.originalDueDate).toISOString() }),
                ...(activity.actualDate && { actualDate: new Date(activity.actualDate).toISOString() }),
            }));
        }

        await db.saveProject(dataToSave);
        toast({ title: `Project ${project?.id ? 'updated' : 'created'}.`});
        onSave();
    } catch(error) {
        console.error("Failed to save project:", error);
        toast({ variant: 'destructive', title: 'Error saving project.' });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {canManageProjectCore && (
          <div>
              <h2 className="text-xl font-semibold mb-4">Project Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <FormField
                      control={form.control}
                      name="projectNumber"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Project Number</FormLabel>
                          <FormControl>
                              <Input {...field} />
                          </FormControl>
                          <FormMessage />
                          </FormItem>
                      )}
                      />
                  <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Client Name</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                              <SelectTrigger>
                                  <SelectValue placeholder="Select a client..." />
                              </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                              {vendors.map(vendor => (
                                  <SelectItem key={vendor.id} value={vendor.companyName}>{vendor.companyName}</SelectItem>
                              ))}
                              </SelectContent>
                          </Select>
                          <FormMessage />
                          </FormItem>
                      )}
                  />
              </div>
               <div className="mt-4">
                  <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Project Description</FormLabel>
                          <FormControl>
                              <Textarea {...field} />
                          </FormControl>
                          <FormMessage />
                          </FormItem>
                      )}
                      />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <FormField
                      control={form.control}
                      name="startDate"
                      render={({ field }) => (
                          <FormItem className="flex flex-col">
                              <FormLabel>Start Date</FormLabel>
                              <DateField value={field.value} onChange={field.onChange} />
                              <FormMessage />
                          </FormItem>
                      )}
                  />
                  {canViewFinancials && (
                    <>
                      <FormField
                          control={form.control}
                          name="poNumber"
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>PO Number</FormLabel>
                              <FormControl>
                                  <Input {...field} />
                              </FormControl>
                              <FormMessage />
                              </FormItem>
                          )}
                          />
                      <FormField
                          control={form.control}
                          name="poAmount"
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>PO Amount</FormLabel>
                              <FormControl>
                                  <Input type="number" {...field} />
                              </FormControl>
                              <FormMessage />
                              </FormItem>
                          )}
                          />
                    </>
                  )}
              </div>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                   <FormField
                      control={form.control}
                      name="projectedHours"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Projected Hours</FormLabel>
                          <FormControl>
                              <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                          </FormItem>
                      )}
                      />
                   <FormField
                      control={form.control}
                      name="currency"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Currency</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                              <SelectTrigger>
                                  <SelectValue placeholder="Select currency" />
                              </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                              <SelectItem value="INR">INR</SelectItem>
                              <SelectItem value="USD">USD</SelectItem>
                              </SelectContent>
                          </Select>
                          <FormMessage />
                          </FormItem>
                      )}
                      />
                   <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                          <FormItem>
                          <FormLabel>Priority</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                              <SelectTrigger>
                                  <SelectValue placeholder="Set priority" />
                              </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                              <SelectItem value="Low">Low</SelectItem>
                              <SelectItem value="Medium">Medium</SelectItem>
                              <SelectItem value="High">High</SelectItem>
                              </SelectContent>
                          </Select>
                          <FormMessage />
                          </FormItem>
                      )}
                      />
              </div>
          </div>
        )}

        {canManageProjectCore && <Separator />}

        {canManageActivities && (
          <div>
              <div className="flex items-center justify-between mb-4">
                  <div>
                      <h2 className="text-xl font-semibold">Activities</h2>
                      <p className="text-sm text-muted-foreground">Define project tasks. Max 80 activities.</p>
                  </div>
                  <Button type="button" variant="outline" onClick={() => appendActivity({ id: uuidv4(), name: '', accountable: '', currentDueDate: new Date(), status: 'TODO' })}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Activity
                  </Button>
              </div>
              {activityFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 md:grid-cols-4 items-start gap-4 p-4 border rounded-md mb-2 relative">
                      <FormField
                          control={form.control}
                          name={`activities.${index}.name`}
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>Activity Name</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                              </FormItem>
                          )}
                      />
                      <FormField
                          control={form.control}
                          name={`activities.${index}.accountable`}
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>Accountable</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                              </FormItem>
                          )}
                      />
                      <FormField
                          control={form.control}
                          name={`activities.${index}.currentDueDate`}
                          render={({ field }) => (
                               <FormItem className="flex flex-col">
                                  <FormLabel>Expected Date</FormLabel>
                                  <DateField value={field.value} onChange={field.onChange} />
                                  <FormMessage />
                              </FormItem>
                          )}
                      />
                      <Button type="button" variant="ghost" size="icon" className="md:mt-8" onClick={() => removeActivity(index)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                  </div>
              ))}
               {form.formState.errors.activities?.root?.message && (
                  <p className="text-sm font-medium text-destructive">{form.formState.errors.activities.root.message}</p>
              )}
          </div>
        )}

        {canViewFinancials && (
          <>
            <Separator />
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">Payment Milestones</h2>
                     <Button type="button" variant="outline" onClick={() => appendMilestone({ id: uuidv4(), title: '', amount: 0, linkedActivityIds: [] })}>
                        <PlusCircle className="mr-2 h-4 w-4" /> Add Milestone
                    </Button>
                </div>
                 {milestoneFields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-1 md:grid-cols-4 items-start gap-4 p-4 border rounded-md mb-2 relative">
                        <FormField
                            control={form.control}
                            name={`milestones.${index}.title`}
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Milestone Title</FormLabel>
                                <FormControl><Input {...field} /></FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name={`milestones.${index}.amount`}
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Amount</FormLabel>
                                <FormControl><Input type="number" {...field} /></FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name={`milestones.${index}.linkedActivityIds`}
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Link to Activity</FormLabel>
                                <Select onValueChange={(value) => field.onChange([value])} defaultValue={field.value?.[0]}>
                                    <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select an activity..." />
                                    </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                    {watchedActivities.map((activity) => (
                                        activity.name && <SelectItem key={activity.id} value={activity.id}>{activity.name}</SelectItem>
                                    ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                         <Button type="button" variant="ghost" size="icon" className="md:mt-8" onClick={() => removeMilestone(index)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </div>
                ))}
            </div>
          </>
        )}


        <div className="flex justify-end gap-2 pt-8">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save Project</Button>
        </div>
      </form>
    </Form>
  );
};
