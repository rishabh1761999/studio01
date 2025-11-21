
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { TimeLog, type Project } from '@/lib/types';
import { useAuth } from '../auth/auth-provider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useMemo } from 'react';

const timeLogSchema = z.object({
  activityId: z.string({ required_error: "Please select an activity." }),
  date: z.date({ required_error: 'A date is required.' }),
  hours: z.coerce.number().min(0.5, 'Must be at least 0.5 hours').max(24, 'Cannot log more than 24 hours'),
  description: z.string().min(1, 'Description is required'),
});

type TimeLogFormValues = z.infer<typeof timeLogSchema>;

interface TimesheetFormProps {
  project: Project | null;
  onSave: (data: Omit<TimeLog, 'id' | 'userId'>) => void;
  onCancel: () => void;
}

export const TimesheetForm = ({ project, onSave, onCancel }: TimesheetFormProps) => {
  const { user } = useAuth();
  
  const assignedActivities = useMemo(() => {
    return project?.activities.filter(a => a.assignedUserId === user?.id) || [];
  }, [project, user]);

  const form = useForm<TimeLogFormValues>({
    resolver: zodResolver(timeLogSchema),
    defaultValues: {
      date: new Date(),
      hours: 1,
      description: '',
    },
  });
  
  const selectedActivityId = form.watch('activityId');
  const selectedActivity = project?.activities.find(a => a.id === selectedActivityId);

  const loggedHoursForActivity = useMemo(() => {
    if (!project || !selectedActivityId) return 0;
    return project.timeLogs
      ?.filter(log => log.activityId === selectedActivityId)
      .reduce((sum, log) => sum + log.hours, 0) || 0;
  }, [project, selectedActivityId]);


  const onSubmit = (data: TimeLogFormValues) => {
    onSave(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="activityId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Activity</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an activity you worked on..." />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {assignedActivities.map(activity => (
                    <SelectItem key={activity.id} value={activity.id}>
                      {activity.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedActivity && selectedActivity.allottedHours && (
                <p className="text-sm text-muted-foreground mt-1">
                  Budget: {selectedActivity.allottedHours} hrs / Logged: {loggedHoursForActivity.toFixed(1)} hrs
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Date</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full pl-3 text-left font-normal',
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
                    disabled={(date) =>
                      date > new Date() || date < new Date('1900-01-01')
                    }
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
          name="hours"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Hours</FormLabel>
              <FormControl>
                <Input type="number" step="0.5" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="What did you work on?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button type="submit">Save Log</Button>
        </div>
      </form>
    </Form>
  );
};
