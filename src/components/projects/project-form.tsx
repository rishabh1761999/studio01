'use client';

import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProjectSchema, type Project, type Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, PlusCircle, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Separator } from '../ui/separator';

interface ProjectFormProps {
  project: Partial<Project> | null;
  onSave: (project: Project) => void;
  onCancel: () => void;
}

export const ProjectForm = ({ project, onSave, onCancel }: ProjectFormProps) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);

  useEffect(() => {
    const storedVendors = localStorage.getItem('vendors');
    if (storedVendors) {
      setVendors(JSON.parse(storedVendors));
    }
  }, []);

  const form = useForm<Project>({
    resolver: zodResolver(ProjectSchema),
    defaultValues: {
      id: project?.id || crypto.randomUUID(),
      projectNumber: project?.projectNumber || '',
      name: project?.name || '', // Will be derived from description
      description: project?.description || '',
      clientName: project?.clientName || '',
      startDate: project?.startDate ? new Date(project.startDate) : new Date(),
      poNumber: project?.poNumber || '',
      poAmount: project?.poAmount || 0,
      projectedHours: project?.projectedHours || 0,
      currency: project?.currency || 'INR',
      priority: project?.priority || 'Medium',
      status: project?.status || 'Not Started',
      activities: project?.activities || [],
      paymentMilestones: project?.paymentMilestones || [],
      timeLogs: project?.timeLogs || [],
    },
  });

  const { fields: activityFields, append: appendActivity, remove: removeActivity } = useFieldArray({
    control: form.control,
    name: 'activities',
  });

  const { fields: milestoneFields, append: appendMilestone, remove: removeMilestone } = useFieldArray({
    control: form.control,
    name: 'paymentMilestones',
  });

  const watchedActivities = form.watch('activities');

  const onSubmit = (data: Project) => {
    // Deriving `name` from `description` as it is not in the form
    data.name = data.description.substring(0, 20) + '...';
    onSave(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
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
                        <Popover>
                            <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                variant={'outline'}
                                className={cn(
                                    'pl-3 text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                )}
                                >
                                {field.value ? (
                                    format(field.value, 'PPP')
                                ) : (
                                    <span>Pick a date</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="poNumber"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>PO Number</FormLabel>
                        <FormControl>
                            <Input {...field} value={field.value || ''}/>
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
                            <Input type="number" {...field} value={field.value || 0}/>
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                 <FormField
                    control={form.control}
                    name="projectedHours"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Projected Hours</FormLabel>
                        <FormControl>
                            <Input type="number" {...field} value={field.value || 0} />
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

        <Separator />

        <div>
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-xl font-semibold">Activities</h2>
                    <p className="text-sm text-muted-foreground">Define project tasks. Max 80 activities.</p>
                </div>
                <Button type="button" variant="outline" onClick={() => appendActivity({ id: crypto.randomUUID(), name: '', accountable: '', currentDueDate: new Date(), status: 'To Do' })}>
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
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button variant="outline" className={cn('pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}>
                                            {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                            </Button>
                                        </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                                </Popover>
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

        <Separator />

        <div>
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Payment Milestones</h2>
                 <Button type="button" variant="outline" onClick={() => appendMilestone({ id: crypto.randomUUID(), title: '', amount: 0, activityId: '' })}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Milestone
                </Button>
            </div>
             {milestoneFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-4 items-start gap-4 p-4 border rounded-md mb-2 relative">
                    <FormField
                        control={form.control}
                        name={`paymentMilestones.${index}.title`}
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
                        name={`paymentMilestones.${index}.amount`}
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
                        name={`paymentMilestones.${index}.activityId`}
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Link to Activity</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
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
