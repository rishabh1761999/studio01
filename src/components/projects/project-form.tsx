
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProjectSchema, type Project, type Vendor, type User } from '@/lib/types';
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
import { db } from '@/lib/db';

const defaultActivity = { 
  id: '', 
  name: '', 
  assignedUserId: '',
  allottedHours: 0,
  currentDueDate: new Date(), 
  status: 'TODO' as const, 
  isCritical: false 
};

const defaultNewProject: Project = {
  id: '',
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
};


interface ProjectFormProps {
  project: Partial<Project> | null;
  onSave: () => void;
  onCancel: () => void;
}

export const ProjectForm = ({ project, onSave, onCancel }: ProjectFormProps) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const canManageProjectCore = user?.permissions.canManageProjectCore;
  const canViewFinancials = user?.permissions.canViewFinancials;
  const canManageActivities = user?.permissions.canManageActivities;

  useEffect(() => {
    const fetchData = async () => {
        if (canManageProjectCore) {
            const vendorList = await db.getVendors();
            setVendors(vendorList);
        }
        if (canManageActivities) {
            const userList = await db.getAllUsers();
            setUsers(userList);
        }
    };
    fetchData();
  }, [canManageProjectCore, canManageActivities]);

  const form = useForm<Project>({
    resolver: zodResolver(ProjectSchema),
    defaultValues: project?.id 
      ? { ...defaultNewProject, ...project, startDate: project.startDate ? new Date(project.startDate) : new Date() }
      : { ...defaultNewProject, id: uuidv4() },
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
        
        // This is the robust serialization step, similar to what Zoho would do.
        // It creates a clean data object and ensures all dates are in the correct string format for Firestore.
        const dataToSave = {
          ...data,
          startDate: data.startDate instanceof Date ? data.startDate.toISOString() : new Date().toISOString(),
          activities: (data.activities || []).map(activity => ({
            ...activity,
            currentDueDate: activity.currentDueDate instanceof Date ? activity.currentDueDate.toISOString() : new Date().toISOString(),
            originalDueDate: activity.originalDueDate instanceof Date ? activity.originalDueDate.toISOString() : undefined,
            actualDate: activity.actualDate instanceof Date ? activity.actualDate.toISOString() : undefined,
            dateRevisionHistory: (activity.dateRevisionHistory || []).map(revision => ({
                ...revision,
                previousDate: revision.previousDate instanceof Date ? revision.previousDate.toISOString() : new Date().toISOString(),
                newDate: revision.newDate instanceof Date ? revision.newDate.toISOString() : new Date().toISOString(),
                changedOn: revision.changedOn instanceof Date ? revision.changedOn.toISOString() : new Date().toISOString(),
            }))
          }))
        };
        
        await db.saveProject(dataToSave as Project);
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

        {(canManageProjectCore && canManageActivities) && <Separator />}

        {canManageActivities && (
          <div>
              <div className="flex items-center justify-between mb-4">
                  <div>
                      <h2 className="text-xl font-semibold">Activities</h2>
                      <p className="text-sm text-muted-foreground">Define project tasks. Max 80 activities.</p>
                  </div>
                  <Button type="button" variant="outline" onClick={() => appendActivity({ ...defaultActivity, id: uuidv4() })}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Activity
                  </Button>
              </div>
              {activityFields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-1 md:grid-cols-[2fr,1fr,1fr,1fr,auto] items-start gap-4 p-4 border rounded-md mb-2 relative">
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
                          name={`activities.${index}.assignedUserId`}
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>Accountable</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select user..." />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {users.map(user => (
                                    <SelectItem key={user.id} value={user.id}>{user.username}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                              </FormItem>
                          )}
                      />
                      <FormField
                          control={form.control}
                          name={`activities.${index}.allottedHours`}
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel>Allotted (hrs)</FormLabel>
                              <FormControl><Input type="number" {...field} /></FormControl>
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
