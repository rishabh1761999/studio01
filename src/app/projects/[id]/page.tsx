

"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type Project, type Invoice, type Activity, type Milestone, type Payment, type DateRevision, type ActivityStatus, User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, differenceInDays, isAfter, isBefore, startOfToday, isSameDay } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { DndContext, closestCenter, DragEndEvent, useDroppable, useDraggable, DragOverlay, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Loader2,
  Calendar as CalendarIcon,
  ArrowLeft,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Bell,
  MoreHorizontal,
  History,
  LayoutGrid,
  List,
  Star,
  PanelLeft,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useParams, useRouter } from 'next/navigation';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import * as XLSX from 'xlsx';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { DateField } from '@/components/shared/date-field';
import {
  Sidebar,
  SidebarProvider,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarContent,
  SidebarHeader,
  SidebarTrigger,
  SidebarFooter,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Icons } from '@/components/icons';
import { getFirestore, doc, getDoc, collection, getDocs, setDoc } from 'firebase/firestore';
import { useAuth } from '@/components/auth/auth-provider';
import { db } from '@/lib/db';

const isObject = (item: any): item is Record<string, any> => {
  return (item && typeof item === 'object' && !Array.isArray(item));
};

const convertTimestampsToDates = (data: any): any => {
    if (!data) {
        return data;
    }
    // Check if it's a Firestore Timestamp
    if (typeof data.toDate === 'function') {
        return data.toDate();
    }
    if (typeof data.seconds === 'number' && typeof data.nanoseconds === 'number') {
        return new Date(data.seconds * 1000 + data.nanoseconds / 1000000);
    }
    // If it's an array, recursively convert each item
    if (Array.isArray(data)) {
        return data.map(item => convertTimestampsToDates(item));
    }
    // If it's an object, recursively convert each value
    if (isObject(data)) {
        const newData: Record<string, any> = {};
        for (const key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                newData[key] = convertTimestampsToDates(data[key]);
            }
        }
        return newData;
    }
    // Return primitive values as is
    return data;
};


const extendedDb = {
    ...db,
    getProjectById: async (id: string): Promise<Project | null> => {
        const firestore = getFirestore();
        const projectDocRef = doc(firestore, 'projects', id);
        const projectDoc = await getDoc(projectDocRef);
        
        if (!projectDoc.exists()) {
            return null;
        }

        const data = projectDoc.data();
        const convertedData = convertTimestampsToDates(data);
        
        return {
            ...convertedData,
            id: projectDoc.id,
        } as Project;
    },
    getInvoicesForProject: async (projectId: string): Promise<Invoice[]> => {
        const firestore = getFirestore();
        const invoicesColRef = collection(firestore, 'projects', projectId, 'invoices');
        const invoiceSnapshot = await getDocs(invoicesColRef);
        return invoiceSnapshot.docs.map(doc => {
            const data = doc.data();
            const convertedData = convertTimestampsToDates(data);
            return {
                ...convertedData,
                id: doc.id,
            } as Invoice;
        });
    },
    saveInvoice: async (projectId: string, invoice: Invoice) => {
        const firestore = getFirestore();
        const invoiceRef = doc(firestore, 'projects', projectId, 'invoices', invoice.id);
        const cleanInvoice = JSON.parse(JSON.stringify(invoice));
        await setDoc(invoiceRef, cleanInvoice, { merge: true });
        return invoice;
    }
}


const paymentFormSchema = z.object({
    paymentDate: z.date(),
    amount: z.number().min(0.01, "Payment amount must be greater than zero."),
    reference: z.string().optional(),
});
type PaymentFormData = z.infer<typeof paymentFormSchema>;

const PaymentForm = ({ invoice, project, onSave, onCancel }: { invoice: Invoice, project: Project, onSave: (payment: Payment) => void, onCancel: () => void }) => {
    const { toast } = useToast();
    
    const invoiceTotal = useMemo(() => invoice.lines.reduce((sum, l) => sum + l.amount, 0), [invoice.lines]);
    const paidAmount = useMemo(() => (invoice.payments || []).reduce((sum, p) => sum + p.amount, 0), [invoice.payments]);
    const dueAmount = useMemo(() => invoiceTotal - paidAmount, [invoiceTotal, paidAmount]);

    const form = useForm<PaymentFormData>({
        resolver: zodResolver(paymentFormSchema),
        defaultValues: {
            paymentDate: new Date(),
            amount: dueAmount > 0 ? parseFloat(dueAmount.toFixed(2)) : 0,
            reference: ''
        }
    });

    const { control, handleSubmit } = form;

    const handleSave = (data: PaymentFormData) => {
        if (data.amount > dueAmount) {
            toast({ variant: 'destructive', title: "Payment exceeds due amount", description: `Cannot record payment for more than ${project.currency} ${dueAmount.toLocaleString()}` });
            return;
        }
        onSave({
            id: crypto.randomUUID(),
            ...data,
        });
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(handleSave)} className="space-y-4">
                <DialogDescription className="flex items-center gap-2">
                    Invoice Total: {project.currency} {invoiceTotal.toLocaleString()} | Due: {project.currency} {dueAmount.toLocaleString()}
                </DialogDescription>
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                        control={control}
                        name="paymentDate"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Payment Date</FormLabel>
                                <DateField value={field.value} onChange={field.onChange} />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={control}
                        name="amount"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Amount ({project.currency})</FormLabel>
                                <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <FormField
                    control={control}
                    name="reference"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Reference (UTR, Cheque No., etc.)</FormLabel>
                            <Input {...field} value={field.value ?? ''} />
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
                    <Button type="submit">Record Payment</Button>
                </DialogFooter>
            </form>
        </FormProvider>
    );
};

const ActivityCard = React.forwardRef<HTMLDivElement, { activity: Activity, isOverlay?: boolean }>(
  ({ activity, isOverlay, ...props }, ref) => {
    return (
      <div
        ref={ref}
        {...props}
        className={cn(
          "bg-card p-3 rounded-md border touch-manipulation",
          isOverlay && "shadow-lg"
        )}
      >
        <p className="font-semibold text-sm mb-2 flex items-center gap-2">
            {activity.isCritical && <Star className="h-4 w-4 fill-yellow-400 text-yellow-500 shrink-0" />}
            {activity.name}
        </p>
        <div className="text-xs text-muted-foreground flex justify-between items-center">
            <span>{activity.accountable}</span>
            <span className="flex items-center gap-1">
                <CalendarIcon className="h-3 w-3" />
                {activity.currentDueDate ? format(new Date(activity.currentDueDate), 'dd-MMM') : 'N/A'}
            </span>
        </div>
      </div>
    );
  }
);
ActivityCard.displayName = 'ActivityCard';


const SortableActivityCard = ({ activity }: { activity: Activity }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: activity.id, data: { type: 'card', activity } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ActivityCard activity={activity} />
    </div>
  );
};


const BoardColumn = ({ id, title, activities }: { id: ActivityStatus, title: string, activities: Activity[] }) => {
    const { setNodeRef } = useDroppable({ id, data: { type: 'column' } });
    return (
        <div ref={setNodeRef} className="flex flex-col w-72 shrink-0">
            <div className="font-semibold px-2 py-1 mb-2">{title} ({activities.length})</div>
            <ScrollArea className="h-full">
                <div className="flex flex-col gap-2 p-2 bg-muted/50 rounded-md min-h-[100px]">
                    <SortableContext items={activities.map(a => a.id)} strategy={verticalListSortingStrategy}>
                        {activities.map(activity => <SortableActivityCard key={activity.id} activity={activity} />)}
                    </SortableContext>
                </div>
            </ScrollArea>
        </div>
    );
};


const ActivityBoard = ({ project, onActivityUpdate }: { project: Project, onActivityUpdate: (activityId: string, updates: Partial<Activity>) => void }) => {
    const [activities, setActivities] = useState(project.activities);
    const [activeId, setActiveId] = useState<string | null>(null);

    useEffect(() => {
        setActivities(project.activities);
    }, [project.activities]);

    const sensors = useSensors(useSensor(PointerSensor, {
        activationConstraint: {
            distance: 8,
        },
    }));

    const columns: { id: ActivityStatus; title: string }[] = [
        { id: 'TODO', title: 'To Do' },
        { id: 'IN_PROGRESS', title: 'In Progress' },
        { id: 'DONE', title: 'Done' }
    ];

    const activitiesByStatus = useMemo(() => {
        const grouped: Record<ActivityStatus, Activity[]> = {
            'TODO': [],
            'IN_PROGRESS': [],
            'DONE': []
        };
        activities.forEach(activity => {
            const status = activity.status || 'TODO';
            if (grouped[status]) {
                grouped[status].push(activity);
            }
        });
        return grouped;
    }, [activities]);

    const activeActivity = useMemo(() => activeId ? activities.find(a => a.id === activeId) : null, [activeId, activities]);

    const handleDragStart = (event: DragEndEvent) => {
        setActiveId(event.active.id as string);
    };

    const handleDragOver = (event: any) => {
      const { active, over } = event;
      if (!over) return;
  
      const activeId = active.id;
      const overId = over.id;
  
      if (activeId === overId) return;
  
      const isActiveACard = active.data.current?.type === 'card';
      const isOverAColumn = over.data.current?.type === 'column';
  
      if (isActiveACard && isOverAColumn) {
        const activeIndex = activities.findIndex(a => a.id === activeId);
        const overColumnId = overId as ActivityStatus;
        const activeActivity = activities[activeIndex];
        
        if (activeActivity.status !== overColumnId) {
          const newItems = [...activities];
          newItems[activeIndex] = { ...newItems[activeIndex], status: overColumnId };
          setActivities(newItems);
        }
      }
    };
    
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const originalActivity = project.activities.find(a => a.id === active.id);
        const updatedActivity = activities.find(a => a.id === active.id);

        if (!originalActivity || !updatedActivity) return;

        if (originalActivity.status !== updatedActivity.status) {
            onActivityUpdate(updatedActivity.id, { status: updatedActivity.status });
        }
    };

    return (
        <DndContext 
            sensors={sensors} 
            onDragStart={handleDragStart} 
            onDragEnd={handleDragEnd} 
            onDragOver={handleDragOver}
            collisionDetection={closestCenter}
        >
            <ScrollArea className="w-full whitespace-nowrap">
                 <div className="flex gap-4 p-4">
                    {columns.map(col => (
                        <BoardColumn key={col.id} id={col.id} title={col.title} activities={activitiesByStatus[col.id]} />
                    ))}
                </div>
                 <ScrollBar orientation="horizontal" />
            </ScrollArea>
             <DragOverlay>
                {activeActivity ? <ActivityCard activity={activeActivity} isOverlay /> : null}
            </DragOverlay>
        </DndContext>
    );
};


export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [project, setProject] = useState<Project | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  const canManageActivities = user?.permissions?.canManageActivities;
  const canUpdateActivityProgress = user?.permissions?.canUpdateActivityProgress;
  const canViewFinancials = user?.permissions?.canViewFinancials;
  const canManageProjectCore = user?.permissions?.canManageProjectCore;

  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<{ activityId: string; previousDate: Date; newDate: Date; reason: string } | null>(null);
  const [delayReasonData, setDelayReasonData] = useState<{ activityId: string; actualDate: Date; reason: string } | null>(null);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [activityFilter, setActivityFilter] = useState('');
  const [activityView, setActivityView] = useState<'list' | 'board'>('list');

  const userMap = useMemo(() => {
    return users.reduce((acc, u) => {
        acc[u.id] = u.username;
        return acc;
    }, {} as Record<string, string>);
  }, [users]);

  const loadProjectData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
        const [projectData, userData, invoiceData] = await Promise.all([
            extendedDb.getProjectById(id),
            db.getAllUsers(),
            canViewFinancials ? extendedDb.getInvoicesForProject(id) : Promise.resolve([]),
        ]);

        if (!projectData) {
            toast({ variant: 'destructive', title: 'Project not found' });
            router.push('/');
            return;
        }

        const sanitizedActivities = (projectData.activities || []).map(a => ({
            ...a,
            status: a.status || 'TODO',
            isCritical: a.isCritical || false,
        }));
        
        setProject({ ...projectData, activities: sanitizedActivities, milestones: projectData.milestones || [] });
        setUsers(userData);
        setInvoices(invoiceData);
        
    } catch (error) {
      console.error("Failed to load project details", error);
      toast({ variant: 'destructive', title: 'Error loading project' });
    } finally {
      setIsLoading(false);
    }
  }, [id, toast, canViewFinancials, router]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);
  
  const handleDueDateChange = (activityId: string, newDate?: Date) => {
    if (!project || !newDate || !canManageActivities) return;
    const activity = project.activities.find(a => a.id === activityId);
    if (!activity || !activity.currentDueDate) return;
  
    if (isSameDay(newDate, new Date(activity.currentDueDate))) return;
  
    setEditingActivity({
      activityId,
      previousDate: new Date(activity.currentDueDate),
      newDate,
      reason: '',
    });
  };

  const handleUpdateDueDate = async () => {
    if (!project || !editingActivity || !editingActivity.reason.trim() || !canManageActivities) {
        toast({ variant: 'destructive', title: "A reason is required to change the date."});
        return;
    }
  
    const updatedActivities = project.activities.map(a => {
      if (a.id === editingActivity.activityId) {
        const newRevision: DateRevision = {
          type: 'EXPECTED_DATE_CHANGE',
          previousDate: editingActivity.previousDate,
          newDate: editingActivity.newDate,
          changedOn: new Date(),
          reason: editingActivity.reason,
        };
        return {
          ...a,
          currentDueDate: editingActivity.newDate,
          dateRevisionHistory: [...(a.dateRevisionHistory || []), newRevision],
        };
      }
      return a;
    });
  
    const updatedProject = { ...project, activities: updatedActivities };
    await db.saveProject(updatedProject);
    setProject(updatedProject);
    toast({ title: 'Expected date updated with reason.' });
    setEditingActivity(null);
  };

  const handleProjectStatusChange = async (newStatus: Project['status']) => {
    if (!project || project.status === newStatus || !canManageProjectCore) return;

    const updatedProject = { ...project, status: newStatus };
    await db.saveProject(updatedProject);
    setProject(updatedProject);
    toast({ title: `Project status updated to ${newStatus}` });
  };


  const handleActualDateChange = (activityId: string, actualDate?: Date) => {
    if (!canUpdateActivityProgress) return;
    if (!project) return;
    
    if(!actualDate) {
        updateActivityAndMilestones(
            project.activities.map(a => a.id === activityId ? { ...a, actualDate: undefined, status: 'TODO' } : a)
        );
        return;
    }
    
    const activity = project.activities.find(a => a.id === activityId);
    if (!activity || !activity.currentDueDate) return;

    const expectedDate = new Date(activity.currentDueDate);
    if (isAfter(actualDate, expectedDate)) {
        setDelayReasonData({ activityId, actualDate, reason: '' });
    } else {
        const updatedActivities = project.activities.map(a =>
            a.id === activityId ? { ...a, actualDate, status: 'DONE' } : a
        );
        updateActivityAndMilestones(updatedActivities);
    }
  };

  const handleActivityUpdate = async (activityId: string, updates: Partial<Activity>) => {
    if (!project || !canUpdateActivityProgress) return;
    
    const activity = project.activities.find(a => a.id === activityId);
    if (!activity) return;

    const newUpdates = { ...updates };

    if (newUpdates.status) {
        if (newUpdates.status === 'DONE') {
            const actualDate = new Date();
            newUpdates.actualDate = actualDate;
            if (activity.currentDueDate && isAfter(actualDate, new Date(activity.currentDueDate))) {
                 setDelayReasonData({ activityId, actualDate, reason: '' });
                 // Optimistically update the UI
                 const tempActivities = project.activities.map(a => a.id === activityId ? {...a, ...newUpdates} : a);
                 setProject({...project, activities: tempActivities});
                 return;
            }
        } else {
            newUpdates.actualDate = undefined;
        }
    }
    
    const updatedActivities = project.activities.map(a =>
      a.id === activityId ? { ...a, ...newUpdates } : a
    );
    await updateActivityAndMilestones(updatedActivities);

    if (updates.status) {
        toast({ title: `Activity moved to "${updates.status.replace('_', ' ')}"` });
    } else if (updates.isCritical !== undefined) {
        toast({ title: `Activity marked as ${updates.isCritical ? 'critical' : 'not critical'}` });
    }
};

  const handleSaveDelayReason = async () => {
    if (!project || !delayReasonData || !delayReasonData.reason.trim()) {
      toast({ variant: 'destructive', title: "A reason for the delay is required." });
      return;
    }
    
    const activity = project.activities.find(a => a.id === delayReasonData.activityId);
    if (!activity || !activity.currentDueDate) return;
  
    const updatedActivities = project.activities.map(a => {
      if (a.id === delayReasonData.activityId) {
        const newRevision: DateRevision = {
          type: 'DELAY_REASON',
          previousDate: new Date(a.currentDueDate!),
          newDate: delayReasonData.actualDate,
          changedOn: new Date(),
          reason: delayReasonData.reason,
        };
        return {
          ...a,
          status: 'DONE',
          actualDate: delayReasonData.actualDate,
          dateRevisionHistory: [...(a.dateRevisionHistory || []), newRevision],
        };
      }
      return a;
    });

    await updateActivityAndMilestones(updatedActivities);
    toast({ title: 'Delay reason recorded.' });
    setDelayReasonData(null);
  };

  const updateActivityAndMilestones = async (updatedActivities: Activity[]) => {
    if (!project) return;
    const updatedProjectData = { ...project, activities: updatedActivities };

    if(canViewFinancials) {
      const updatedMilestones = (updatedProjectData.milestones || []).map(m => {
          const linkedActivities = m.linkedActivityIds.map(id => updatedActivities.find(a => a.id === id)).filter(Boolean) as Activity[];
          if (m.status !== 'READY_FOR_INVOICE' && linkedActivities.length > 0 && linkedActivities.every(a => a.status === 'DONE')) {
              toast({
                  title: "Ready to Invoice",
                  description: `Milestone "${m.title}" is now ready for invoicing.`,
                  variant: 'default'
              });
              return { ...m, status: 'READY_FOR_INVOICE' as const };
          }
          return m;
      });
      updatedProjectData.milestones = updatedMilestones;
    }

    await db.saveProject(updatedProjectData);
    setProject(updatedProjectData);
  };

  const handleLinkActivityToMilestone = async (activityId: string, milestoneId: string | null) => {
    if(!project || !canViewFinancials) return;
    
    let updatedMilestones = [...(project.milestones || [])];

    updatedMilestones = updatedMilestones.map(m => ({
        ...m,
        linkedActivityIds: m.linkedActivityIds.filter(id => id !== activityId)
    }));
    
    if (milestoneId) {
        const targetMilestoneIndex = updatedMilestones.findIndex(m => m.id === milestoneId);
        if (targetMilestoneIndex > -1) {
            updatedMilestones[targetMilestoneIndex].linkedActivityIds.push(activityId);
        }
    }
    
    const updatedProject = {...project, milestones: updatedMilestones};
    await db.saveProject(updatedProject);
    setProject(updatedProject);
    toast({title: 'Activity link updated'});
  };

  const handleUpdateInvoiceStatus = async (invoiceId: string, status: Invoice['status']) => {
      const invoice = invoices.find(inv => inv.id === invoiceId);
      if (!invoice || !project) return;
      
      let updatedInvoice = {...invoice, status };
      if (status === 'SENT' && !invoice.issueDate) {
          updatedInvoice.issueDate = new Date();
      }

      await extendedDb.saveInvoice(project.id, updatedInvoice);
      setInvoices(invoices.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
      toast({ title: `Invoice marked as ${status}`});
  };

  const handleCancelInvoice = async (invoiceId: string) => {
      if(!project) return;

      const invoiceToCancel = invoices.find(inv => inv.id === invoiceId);
      if (!invoiceToCancel) return;

      if (invoiceToCancel.payments && invoiceToCancel.payments.length > 0) {
          toast({ variant: 'destructive', title: "Cannot cancel invoice with payments" });
          return;
      }
      
      const updatedInvoice = {...invoiceToCancel, status: 'CANCELLED' as const };
      
      const updatedMilestones = [...(project.milestones || [])];
        invoiceToCancel.lines.forEach(line => {
        const milestone = updatedMilestones.find(m => m.id === line.milestoneId);
        if (milestone) {
            milestone.invoicedAmount = Math.max(0, (milestone.invoicedAmount || 0) - line.amount);
        }
        });

      const updatedProject = {...project, milestones: updatedMilestones };
      await db.saveProject(updatedProject);
      await extendedDb.saveInvoice(project.id, updatedInvoice);

      setProject(updatedProject);
      setInvoices(invoices.map(inv => inv.id === invoiceId ? updatedInvoice : inv));
      toast({ title: `Invoice ${invoiceToCancel.invoiceNumber} cancelled`});
  };

  const handleRecordPayment = async (payment: Payment) => {
    if (!selectedInvoiceForPayment || !project) return;
    
    const invoice = selectedInvoiceForPayment;
    const updatedPayments = [...(invoice.payments || []), payment];
    const paidTotal = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
    const invoiceTotal = invoice.lines.reduce((sum, l) => sum + l.amount, 0);
    
    let newStatus: Invoice['status'] = invoice.status;
    if (paidTotal >= invoiceTotal) {
        newStatus = 'PAID';
    } else if (paidTotal > 0) {
        newStatus = 'PARTIALLY_PAID';
    }
    
    const updatedInvoice = { ...invoice, payments: updatedPayments, status: newStatus };
    await extendedDb.saveInvoice(project.id, updatedInvoice);
    setInvoices(invoices.map(inv => (inv.id === invoice.id ? updatedInvoice : inv)));
    toast({ title: 'Payment recorded successfully' });
    
    setIsPaymentFormOpen(false);
    setSelectedInvoiceForPayment(null);
  };

  const handleUpdateMilestoneStatus = async (milestoneId: string, status: Milestone['status']) => {
    if (!project || !project.milestones) return;

    if (status === 'PAYMENT_RECEIVED') {
        const hasInvoice = invoices.some(inv => inv.lines.some(line => line.milestoneId === milestoneId) && inv.status !== 'CANCELLED');
        if (!hasInvoice) {
            toast({
                title: "No Invoice Found",
                description: "You must create an invoice for this milestone before recording a payment.",
                variant: 'destructive',
            });
            return;
        }
        const relevantInvoice = invoices.find(inv => inv.lines.some(l => l.milestoneId === milestoneId) && inv.status !== 'CANCELLED' && inv.status !== 'PAID');
        if (relevantInvoice) {
            setSelectedInvoiceForPayment(relevantInvoice);
            setIsPaymentFormOpen(true);
        } else {
             toast({
                title: "Invoice Already Paid",
                description: "The invoice for this milestone has already been paid.",
            });
        }
    } else {
        const updatedMilestones = project.milestones.map(m => m.id === milestoneId ? { ...m, status } : m);
        const updatedProject = { ...project, milestones: updatedMilestones };
        await db.saveProject(updatedProject);
        setProject(updatedProject);
        toast({ title: `Milestone status updated to ${status?.replace(/_/g, ' ')}` });
    }
  };


  if (isLoading || !user) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!project) {
    return <div className="p-8 text-center">Project not found.</div>;
  }
  
  const overdueInvoices = invoices.filter(inv => 
    (inv.status === 'SENT' || inv.status === 'PARTIALLY_PAID') && inv.dueDate &&
    isBefore(new Date(inv.dueDate), startOfToday())
  );
  
  const totalInvoiced = invoices
    .filter(inv => inv.status !== 'CANCELLED')
    .reduce((sum, inv) => sum + inv.lines.reduce((lineSum, line) => lineSum + line.amount, 0), 0);
  
  const totalPaid = invoices.reduce((sum, inv) => sum + (inv.payments || []).reduce((paySum, p) => paySum + p.amount, 0), 0);

  const getBadgeVariant = (status: Invoice['status']) => {
    switch (status) {
      case 'PAID':
        return 'default'; // Success was not defined, using default
      case 'SENT':
        return 'default';
       case 'PARTIALLY_PAID':
        return 'secondary';
      case 'CANCELLED':
        return 'destructive';
      default:
        return 'outline';
    }
  };


  return (
    <SidebarProvider>
        <Sidebar>
            <SidebarHeader>
                <div className="flex items-center justify-between p-2">
                    <Link href="/" className="flex items-center gap-2 font-bold text-lg">
                        <Icons.logo className="h-8 w-8 text-white" />
                        <span className="font-headline text-sidebar-foreground group-data-[state=collapsed]:hidden">ProMaestro</span>
                    </Link>
                </div>
            </SidebarHeader>
            <SidebarContent>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            onClick={() => router.push('/')}
                            tooltip={{ children: 'Dashboard', side: "right", align: "center" }}
                        >
                            <ArrowLeft />
                            <span className="group-data-[state=collapsed]:hidden">Back to Dashboard</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarContent>
             <SidebarFooter className="mt-auto">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton onClick={() => {}} tooltip={{ children: 'Logout', side: 'right', align: 'center'}}>
                            <PanelLeft />
                            <span className="group-data-[state=collapsed]:hidden">Logout</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
        <SidebarInset>
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <SidebarTrigger className="md:hidden"/>
                <div className="flex items-center gap-4">
                     <h1 className="text-xl font-semibold shrink-0">Project Details</h1>
                </div>
                <div className="ml-auto flex items-center gap-4">
                    {canViewFinancials && (
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" size="icon" className="relative">
                                <Bell className="h-4 w-4" />
                                {overdueInvoices.length > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
                                        {overdueInvoices.length}
                                    </span>
                                )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80">
                            <div className="grid gap-4">
                                <div className="space-y-2">
                                    <h4 className="font-medium leading-none">Overdue Payments</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Follow up on these invoices.
                                    </p>
                                </div>
                                <div className="grid gap-2">
                                    {overdueInvoices.length > 0 ? overdueInvoices.map(inv => (
                                        <div key={inv.id} className="grid grid-cols-[25px_1fr] items-start pb-4 last:mb-0 last:pb-0">
                                            <span className="flex h-2 w-2 translate-y-1 rounded-full bg-destructive" />
                                            <div className="grid gap-1">
                                                <p className="text-sm font-medium leading-none">
                                                    Invoice {inv.invoiceNumber}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    Overdue by {inv.dueDate ? differenceInDays(new Date(), new Date(inv.dueDate)) : 0} days.
                                                </p>
                                            </div>
                                        </div>
                                    )) : <p className="text-sm text-muted-foreground">No overdue invoices. Great job!</p>}
                                </div>
                            </div>
                        </PopoverContent>
                    </Popover>
                    )}
                </div>
            </header>

            <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-3xl">{project.projectNumber}</CardTitle>
                        <CardDescription>{project.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div className="flex flex-col gap-1">
                          <span className="text-muted-foreground">Client</span>
                          <span className="font-semibold">{project.clientName}</span>
                        </div>
                         <div className="flex flex-col gap-1">
                            <span className="text-muted-foreground">Start Date</span>
                            <span className="font-semibold">{project.startDate ? format(new Date(project.startDate), "PPP") : 'N/A'}</span>
                        </div>
                        {canViewFinancials && (
                            <>
                                <div className="flex flex-col gap-1">
                                <span className="text-muted-foreground">PO Number</span>
                                <span className="font-semibold">{project.poNumber}</span>
                                </div>
                                <div className="flex flex-col gap-1">
                                <span className="text-muted-foreground">PO Amount</span>
                                <span className="font-semibold">{project.currency} {project.poAmount?.toLocaleString() || '0'}</span>
                                </div>
                            </>
                        )}
                         <div className="flex flex-col gap-1">
                          <span className="text-muted-foreground">Status</span>
                          <Badge className="w-fit uppercase">{project.status?.replace('_', ' ')}</Badge>
                        </div>
                    </CardContent>
                </Card>
                
                <Dialog open={!!editingActivity} onOpenChange={(isOpen) => !isOpen && setEditingActivity(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Reason for Date Change</DialogTitle>
                            <DialogDescription>
                                Please provide a reason for changing the expected date. This will be logged in the project history.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2">
                            <Label htmlFor="reason" className="text-right">
                              Reason (Required)
                            </Label>
                            <Textarea
                                id="reason"
                                value={editingActivity?.reason || ''}
                                onChange={(e) => setEditingActivity(prev => prev ? { ...prev, reason: e.target.value } : null)}
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="ghost" onClick={() => setEditingActivity(null)}>Cancel</Button>
                            <Button onClick={handleUpdateDueDate} disabled={!editingActivity?.reason.trim()}>Save Change</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={!!delayReasonData} onOpenChange={(isOpen) => !isOpen && setDelayReasonData(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Reason for Delay</DialogTitle>
                            <DialogDescription>
                                The actual date is after the expected date. Please provide a reason for this delay.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-2">
                            <Label htmlFor="delay-reason" className="text-right">
                              Reason (Required)
                            </Label>
                            <Textarea
                                id="delay-reason"
                                value={delayReasonData?.reason || ''}
                                onChange={(e) => setDelayReasonData(prev => prev ? { ...prev, reason: e.target.value } : null)}
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="ghost" onClick={() => setDelayReasonData(null)}>Cancel</Button>
                            <Button onClick={handleSaveDelayReason} disabled={!delayReasonData?.reason.trim()}>Save Reason</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Tabs defaultValue="activities">
                    <TabsList className={cn("grid w-full", canViewFinancials ? "grid-cols-4" : "grid-cols-2")}>
                        <TabsTrigger value="activities">Activities</TabsTrigger>
                        {canViewFinancials && <TabsTrigger value="milestones">Milestones</TabsTrigger>}
                        {canViewFinancials && <TabsTrigger value="invoices">Invoices</TabsTrigger>}
                        <TabsTrigger value="status">Project Status</TabsTrigger>
                    </TabsList>
                    <TabsContent value="activities">
                       <Card>
                            <CardHeader>
                                <div className="flex justify-between items-center">
                                    <CardTitle>Project Activities</CardTitle>
                                    <div className="flex items-center gap-2">
                                         <Input
                                            placeholder="Filter by activity name..."
                                            value={activityFilter}
                                            onChange={(e) => setActivityFilter(e.target.value)}
                                            className="max-w-sm"
                                        />
                                        <div className="flex items-center rounded-md bg-muted p-1">
                                            <Button variant={activityView === 'list' ? 'secondary' : 'ghost'} size="icon" onClick={() => setActivityView('list')}><List className="h-4 w-4"/></Button>
                                            <Button variant={activityView === 'board' ? 'secondary' : 'ghost'} size="icon" onClick={() => setActivityView('board')} disabled={!canUpdateActivityProgress}><LayoutGrid className="h-4 w-4"/></Button>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0">
                              {activityView === 'list' ? (
                                <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>Activity Name</TableHead>
                                        <TableHead>Accountable</TableHead>
                                        <TableHead>Allotted (hrs)</TableHead>
                                        <TableHead>Expected Date</TableHead>
                                        <TableHead>Actual Date</TableHead>
                                        <TableHead>Delay / History</TableHead>
                                        {canViewFinancials && <TableHead>Link to Milestone</TableHead>}
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {(project.activities || [])
                                          .filter(a => a.name.toLowerCase().includes(activityFilter.toLowerCase()))
                                          .map(a => {
                                            const delay = a.actualDate && a.currentDueDate ? differenceInDays(new Date(a.actualDate), new Date(a.currentDueDate)) : 0;
                                            const linkedMilestoneId = canViewFinancials ? project.milestones?.find(m => m.linkedActivityIds.includes(a.id))?.id : undefined;
                                            const hasHistory = a.dateRevisionHistory && a.dateRevisionHistory.length > 0;
                                            
                                            return (
                                            <TableRow key={a.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-6 w-6 shrink-0"
                                                            onClick={() => canManageActivities && handleActivityUpdate(a.id, { isCritical: !a.isCritical })}
                                                            disabled={!canManageActivities}
                                                        >
                                                            <Star className={cn("h-4 w-4", a.isCritical && "fill-yellow-400 text-yellow-500")} />
                                                        </Button>
                                                        {a.name}
                                                    </div>
                                                </TableCell>
                                                <TableCell>{a.assignedUserId ? userMap[a.assignedUserId] : a.accountable}</TableCell>
                                                <TableCell>{a.allottedHours || '-'}</TableCell>
                                                <TableCell className="w-48">
                                                    <DateField 
                                                        value={a.currentDueDate ? new Date(a.currentDueDate): undefined} 
                                                        onChange={(date) => handleDueDateChange(a.id, date)} 
                                                        disabled={!canManageActivities}
                                                    />
                                                </TableCell>
                                                <TableCell className="w-48">
                                                     <DateField value={a.actualDate ? new Date(a.actualDate): undefined} onChange={(date) => handleActualDateChange(a.id, date)} disabled={!canUpdateActivityProgress}/>
                                                </TableCell>
                                                <TableCell className="w-32">
                                                    <div className="flex items-center gap-2">
                                                    {delay > 0 ? <span className="text-destructive font-semibold">{delay} days</span> : (delay <= 0 && a.actualDate ? <span className="text-green-600 font-semibold">On Time</span> : '-')}
                                                    {hasHistory && (
                                                            <Popover>
                                                                <PopoverTrigger asChild>
                                                                    <Button variant="ghost" size="icon"><History className="h-4 w-4" /></Button>
                                                                </PopoverTrigger>
                                                                <PopoverContent>
                                                                    <h4 className="font-semibold text-sm mb-2">Date Change History</h4>
                                                                    <ul className="space-y-2 text-xs">
                                                                        {(a.dateRevisionHistory || []).map((rev, i) => (
                                                                            <li key={i} className="border-b pb-2 last:border-b-0">
                                                                                <p className="font-semibold">
                                                                                    {rev.type === 'DELAY_REASON' ? 'Delay Recorded' : 'Forecast Changed'}
                                                                                </p>
                                                                                <p>
                                                                                    {rev.previousDate ? format(new Date(rev.previousDate), 'dd-MMM-yyyy') : ''}
                                                                                    {' \u2192 '} 
                                                                                    {rev.newDate ? format(new Date(rev.newDate), 'dd-MMM-yyyy') : ''}
                                                                                </p>
                                                                                <p><span className="text-muted-foreground">Reason:</span> {rev.reason || 'N/A'}</p>
                                                                                <p className="text-muted-foreground text-xs">Changed on {rev.changedOn ? format(new Date(rev.changedOn), 'dd-MMM-yyyy') : ''}</p>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </PopoverContent>
                                                            </Popover>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                {canViewFinancials && (
                                                  <TableCell>
                                                      <Select
                                                        value={linkedMilestoneId || ''}
                                                        onValueChange={(value) => handleLinkActivityToMilestone(a.id, value === 'none' ? null : value)}
                                                      >
                                                        <SelectTrigger>
                                                          <SelectValue placeholder="Link..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                          <SelectItem value="none">None</SelectItem>
                                                          <Separator />
                                                          {project.milestones?.map(m => (
                                                            <SelectItem key={m.id} value={m.id}>{m.title}</SelectItem>
                                                          ))}
                                                        </SelectContent>
                                                      </Select>
                                                  </TableCell>
                                                )}
                                            </TableRow>
                                        )})}
                                    </TableBody>
                                </Table>
                              ) : (
                                <ActivityBoard project={project} onActivityUpdate={handleActivityUpdate} />
                              )}
                            </CardContent>
                       </Card>
                    </TabsContent>
                     {canViewFinancials && (
                      <TabsContent value="milestones">
                        <Card>
                              <CardHeader><CardTitle>Payment Milestones</CardTitle></CardHeader>
                              <CardContent>
                                  <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Milestone</TableHead>
                                          <TableHead>Linked Activities</TableHead>
                                          <TableHead className="text-right">Amount</TableHead>
                                          <TableHead className="text-right">Invoiced</TableHead>
                                          <TableHead className="text-right">Remaining</TableHead>
                                          <TableHead>Status</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                          {(project.milestones || []).map(m => {
                                            const linkedActivities = (m.linkedActivityIds || []).map(id => project.activities.find(a => a.id === id)).filter(Boolean) as Activity[];
                                            const remaining = m.amount - (m.invoicedAmount || 0);
                                            const statusText = m.status ? m.status.replace(/_/g, ' ') : 'Pending';

                                            return (
                                              <TableRow key={m.id} className={cn(
                                                  m.status === 'READY_FOR_INVOICE' && 'bg-green-100 dark:bg-green-900/30',
                                                  m.status === 'PAYMENT_RECEIVED' && 'bg-blue-100 dark:bg-blue-900/30'
                                              )}>
                                                  <TableCell>{m.title}</TableCell>
                                                  <TableCell>
                                                    <div className="flex flex-col gap-1">
                                                      {(linkedActivities || []).map(a => (
                                                        <div key={a!.id} className="flex items-center gap-2">
                                                          {a!.status === 'DONE' ? <CheckCircle className="h-4 w-4 text-green-500" /> : <AlertCircle className="h-4 w-4 text-muted-foreground" />}
                                                          <span className="text-xs">{a!.name}</span>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  </TableCell>
                                                  <TableCell className="text-right">{project.currency} {m.amount.toLocaleString()}</TableCell>
                                                  <TableCell className="text-right">{project.currency} {(m.invoicedAmount || 0).toLocaleString()}</TableCell>
                                                  <TableCell className="text-right font-semibold">{project.currency} {remaining.toLocaleString()}</TableCell>
                                                  <TableCell>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="outline" size="sm" className="capitalize">
                                                              {statusText}
                                                              <MoreHorizontal className="ml-2 h-4 w-4"/>
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                          <DropdownMenuItem onSelect={() => handleUpdateMilestoneStatus(m.id, 'INVOICED')}>Invoiced</DropdownMenuItem>
                                                          <DropdownMenuItem onSelect={() => handleUpdateMilestoneStatus(m.id, 'SENT_TO_CLIENT')}>Sent to Client</DropdownMenuItem>
                                                          <DropdownMenuItem onSelect={() => handleUpdateMilestoneStatus(m.id, 'PAYMENT_RECEIVED')}>Payment Received</DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                  </TableCell>
                                              </TableRow>
                                          )})}
                                      </TableBody>
                                  </Table>
                              </CardContent>
                        </Card>
                      </TabsContent>
                     )}
                    {canViewFinancials && (
                      <TabsContent value="invoices">
                          <Card>
                              <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                  <CardTitle>Invoices</CardTitle>
                                  <CardDescription className="flex items-center gap-2">
                                      Total Invoiced: {project.currency} {totalInvoiced.toLocaleString()} / {project.currency} {(project.poAmount || 0).toLocaleString()}
                                      <span className="mx-2">|</span>
                                      Total Paid: {project.currency} {totalPaid.toLocaleString()}
                                  </CardDescription>
                                </div>
                              </CardHeader>
                              <CardContent>
                                  <Table>
                                      <TableHeader><TableRow><TableHead>Number</TableHead><TableHead>Type</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                      <TableBody>
                                          {invoices.map(inv => {
                                            const invoiceTotal = inv.lines.reduce((sum, l) => sum + (l.amount || 0), 0);
                                            const canCancel = inv.status !== 'CANCELLED' && (!inv.payments || inv.payments.length === 0);
                                            return (
                                              <TableRow key={inv.id}>
                                                  <TableCell className="font-semibold">{inv.invoiceNumber}</TableCell>
                                                  <TableCell>{inv.type}</TableCell>
                                                  <TableCell>{inv.issueDate ? format(new Date(inv.issueDate), 'dd MMM yyyy') : ''}</TableCell>
                                                  <TableCell className="text-right">
                                                      {project.currency} {invoiceTotal.toLocaleString()}
                                                  </TableCell>
                                                  <TableCell><Badge variant={getBadgeVariant(inv.status)}>{inv.status.replace(/_/g, ' ')}</Badge></TableCell>
                                                  <TableCell className="space-x-1 text-right">
                                                      <Button 
                                                          variant="outline" 
                                                          size="sm" 
                                                          onClick={(e) => { 
                                                              e.stopPropagation(); 
                                                              setSelectedInvoiceForPayment(inv); 
                                                              setIsPaymentFormOpen(true); 
                                                          }} 
                                                          disabled={inv.status === 'PAID' || inv.status === 'CANCELLED'}
                                                      >
                                                          <DollarSign className="mr-2 h-4 w-4" /> Record Payment
                                                      </Button>

                                                      <Button variant="outline" size="sm" onClick={(e) => {e.stopPropagation(); handleUpdateInvoiceStatus(inv.id, 'SENT')}} disabled={inv.status !== 'DRAFT'}>Mark as Sent</Button>
                                                      
                                                      <AlertDialog>
                                                          <AlertDialogTrigger asChild>
                                                              <Button variant="destructive" size="sm" disabled={!canCancel} onClick={(e) => e.stopPropagation()}>Cancel</Button>
                                                          </AlertDialogTrigger>
                                                          <AlertDialogContent>
                                                              <AlertDialogHeader>
                                                                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                  <AlertDialogDescription>This will cancel the invoice and roll back the invoiced amounts on linked milestones.</AlertDialogDescription>
                                                              </AlertDialogHeader>
                                                              <AlertDialogFooter>
                                                                  <AlertDialogCancel>No</AlertDialogCancel>
                                                                  <AlertDialogAction onClick={() => handleCancelInvoice(inv.id)}>Yes, Cancel Invoice</AlertDialogAction>
                                                              </AlertDialogFooter>
                                                          </AlertDialogContent>
                                                      </AlertDialog>
                                                  </TableCell>
                                              </TableRow>
                                          )})}
                                          {invoices.length === 0 && <TableRow><TableCell colSpan={6} className="text-center">No invoices yet.</TableCell></TableRow>}
                                      </TableBody>
                                  </Table>
                              </CardContent>
                          </Card>
                      </TabsContent>
                    )}
                     <TabsContent value="status">
                        <Card>
                            <CardHeader>
                                <CardTitle>Project Status</CardTitle>
                                <CardDescription>Update the current status of the project.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <RadioGroup
                                    value={project.status}
                                    onValueChange={(newStatus: Project['status']) => handleProjectStatusChange(newStatus)}
                                    className="space-y-2"
                                    disabled={!canManageProjectCore}
                                >
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="ACTIVE" id="status-active" />
                                        <Label htmlFor="status-active">Active</Label>
                                    </div>
                                    <p className="text-sm text-muted-foreground pl-6">The project is currently in progress.</p>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="ON_HOLD" id="status-on-hold" />
                                        <Label htmlFor="status-on-hold">On Hold</Label>
                                    </div>
                                    <p className="text-sm text-muted-foreground pl-6">The project is temporarily paused, often due to client feedback or other external factors.</p>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="COMPLETED" id="status-completed" />
                                        <Label htmlFor="status-completed">Completed</Label>
                                    </div>
                                    <p className="text-sm text-muted-foreground pl-6">The project has been successfully finished and delivered.</p>
                                </RadioGroup>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
                 {selectedInvoiceForPayment && (
                    <Dialog open={isPaymentFormOpen} onOpenChange={(isOpen) => {
                        if (!isOpen) {
                            setSelectedInvoiceForPayment(null);
                        }
                        setIsPaymentFormOpen(isOpen);
                    }}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Record Payment for {selectedInvoiceForPayment.invoiceNumber}</DialogTitle>
                            </DialogHeader>
                            <PaymentForm 
                                invoice={selectedInvoiceForPayment} 
                                project={project} 
                                onSave={(payment) => handleRecordPayment(payment)} 
                                onCancel={() => {
                                    setIsPaymentFormOpen(false); 
                                    setSelectedInvoiceForPayment(null);
                                }} 
                            />
                        </DialogContent>
                    </Dialog>
                 )}
            </main>
        </div>
        </SidebarInset>
    </SidebarProvider>
  );
}

    