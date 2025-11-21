
'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProjectSchema, type Project, type Vendor, type User, type Activity, type Milestone } from '@/lib/types';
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
import { v4 as uuidv4 } from 'uuid';
import { useAuth } from '../auth/auth-provider';
import { db } from '@/lib/db';

const defaultActivity: Omit<Activity, 'id'> = { 
  name: '', 
  assignedUserId: '',
  allottedHours: 0,
  currentDueDate: new Date(), 
  status: 'TODO', 
  isCritical: false,
  dateRevisionHistory: [],
};

const defaultNewProject: Omit<Project, 'id'> = {
  projectNumber: `PROJ-${Math.floor(1000 + Math.random() * 9000)}`,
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
        // Keep the value if it's not undefined, otherwise convert to null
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
      ? {
        ...(project as Project),
        startDate: project.startDate ? new Date(project.startDate) : new Date(),
        activities: project.activities?.map(a => ({
          ...a,
          currentDueDate: a.currentDueDate ? new Date(a.currentDueDate) : new Date(),
          originalDueDate: a.originalDueDate ? new Date(a.originalDueDate) : undefined,
          actualDate: a.actualDate ? new Date(a.actualDate) : undefined,
        })) || [],
        milestones: project.milestones?.map(m => ({
            ...m
        })) || []
      }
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
        const cleanedData = sanitizeDataForFirestore(data);
        await db.saveProject(cleanedData);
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
                                  <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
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
                              <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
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
                  <Button type="button" variant="outline" onClick={() => appendActivity({ ...defaultActivity, id: uuidv4(), currentDueDate: new Date() })}>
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
                              <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} /></FormControl>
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
                                <FormControl><Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} /></FormControl>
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
