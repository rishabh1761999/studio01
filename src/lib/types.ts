
import { z } from 'zod';

export const PrioritySchema = z.enum(['High', 'Medium', 'Low']);
export type Priority = z.infer<typeof PrioritySchema>;

export const ActivityStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
export type ActivityStatus = z.infer<typeof ActivityStatusSchema>;

const toDate = (timestamp: any): Date | undefined => {
    if (!timestamp) return undefined;
    if (timestamp instanceof Date) return val;
    if (typeof val === 'string' || typeof val === 'number') {
        const date = new Date(val);
        if (!isNaN(date.getTime())) {
            return date;
        }
    }
    if (timestamp.toDate) return timestamp.toDate();
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000);
    return undefined;
};

const dateSchema = z.any().transform((val) => {
    if (val instanceof Date) return val;
    if (typeof val === 'string' || typeof val === 'number') {
      const date = new Date(val);
      if (!isNaN(date.getTime())) return date;
    }
    if (val && val.toDate) return val.toDate(); // Firestore Timestamp
    if (val && val.seconds) return new Date(val.seconds * 1000); // Firestore Timestamp from JSON
    return new Date(); // Fallback
});


export const DateRevisionSchema = z.object({
  type: z.enum(['EXPECTED_DATE_CHANGE', 'DELAY_REASON']),
  previousDate: dateSchema,
  newDate: dateSchema,
  changedOn: dateSchema,
  reason: z.string(),
});
export type DateRevision = z.infer<typeof DateRevisionSchema>;

export const ActivitySchema = z.object({
    id: z.string(),
    name: z.string().min(1, "Activity name is required"),
    accountable: z.string().min(1, "Accountable person is required"),
    assignedUserId: z.string().optional(),
    allottedHours: z.coerce.number().optional(),
    currentDueDate: dateSchema,
    originalDueDate: dateSchema.optional(),
    actualDate: dateSchema.optional(),
    status: ActivityStatusSchema.default('TODO'),
    isCritical: z.boolean().default(false),
    dateRevisionHistory: z.array(DateRevisionSchema).optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;


export const PaymentMilestoneSchema = z.object({
    id: z.string(),
    title: z.string().min(1, "Milestone title is required"),
    amount: z.coerce.number().min(0, "Amount must be positive"),
    linkedActivityIds: z.array(z.string()).default([]),
    status: z.enum(['PENDING', 'READY_FOR_INVOICE', 'INVOICED', 'SENT_TO_CLIENT', 'PAYMENT_RECEIVED']).default('PENDING'),
    invoicedAmount: z.number().optional(),
});
export type Milestone = z.infer<typeof PaymentMilestoneSchema>;


export const TimeLogSchema = z.object({
    id: z.string(),
    userId: z.string(),
    activityId: z.string(),
    hours: z.number(),
    date: dateSchema,
    description: z.string(),
    overBudgetReason: z.string().optional(),
});
export type TimeLog = z.infer<typeof TimeLogSchema>;

const ProjectStatusSchema = z.enum(['NOT_STARTED', 'ACTIVE', 'ON_HOLD', 'COMPLETED']);

export const ProjectSchema = z.object({
  id: z.string(),
  projectNumber: z.string().min(1, "Project Number is required"),
  name: z.string(),
  description: z.string().min(1, "Description is required"),
  clientName: z.string().min(1, "Client Name is required"),
  startDate: dateSchema.optional(),
  poNumber: z.string().optional(),
  poAmount: z.coerce.number().optional(),
  projectedHours: z.coerce.number().optional(),
  currency: z.enum(['INR', 'USD']).optional(),
  priority: PrioritySchema.default('Medium'),
  status: ProjectStatusSchema.default('ACTIVE'),
  activities: z.array(ActivitySchema).max(80, "You can add a maximum of 80 activities"),
  milestones: z.array(PaymentMilestoneSchema).optional().default([]),
  timeLogs: z.array(TimeLogSchema).optional().default([]),
});
export type Project = z.infer<typeof ProjectSchema>;

export const VendorSchema = z.object({
    id: z.string(),
    companyName: z.string().min(1, "Company Name is required"),
    gst: z.string().optional(),
    address: z.string().optional(),
    contactPerson: z.string().optional(),
    contactNumber: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
});
export type Vendor = z.infer<typeof VendorSchema>;

export const UserPermissionsSchema = z.object({
    canViewFinancials: z.boolean().default(false),
    canManageProjects: z.boolean().default(true),
    canManageCustomers: z.boolean().default(true),
    canManageUsers: z.boolean().default(false),
    canManageActivities: z.boolean().default(true),
    canUpdateActivityProgress: z.boolean().default(true),
    canManageProjectCore: z.boolean().default(true),
});
export type UserPermissions = z.infer<typeof UserPermissionsSchema>;

export const UserRoleSchema = z.enum(['Admin', 'Member']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserSchema = z.object({
    id: z.string(),
    username: z.string().min(1, "Username is required"),
    email: z.string().email(),
    role: UserRoleSchema,
    permissions: UserPermissionsSchema,
});
export type User = z.infer<typeof UserSchema>;

export const OrganizationProfileSchema = z.object({
    id: z.string(),
    companyName: z.string().optional(),
    address: z.string().optional(),
    gst: z.string().optional(),
    bankName: z.string().optional(),
    accountNumber: z.string().optional(),
    ifsc: z.string().optional(),
    logoUrl: z.string().optional(),
    signatureUrl: z.string().optional(),
});
export type OrganizationProfile = z.infer<typeof OrganizationProfileSchema>;


export const invoiceLineSchema = z.object({
  id: z.string(),
  milestoneId: z.string(),
  description: z.string(),
  amount: z.number(),
});
export type InvoiceLine = z.infer<typeof invoiceLineSchema>;

export const paymentSchema = z.object({
  id: z.string(),
  paymentDate: dateSchema,
  amount: z.number(),
  reference: z.string().optional(),
});
export type Payment = z.infer<typeof paymentSchema>;

export const invoiceSeriesSchema = z.object({
  id: z.string(),
  prefix: z.string(),
  nextNumber: z.number(),
});
export type InvoiceSeries = z.infer<typeof invoiceSeriesSchema>;

export const invoiceSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  invoiceNumber: z.string(),
  type: z.enum(['PROFORMA', 'TAX']),
  issueDate: dateSchema,
  dueDate: dateSchema,
  lines: z.array(invoiceLineSchema),
  status: z.enum(['DRAFT', 'SENT', 'PAID', 'PARTIALLY_PAID', 'CANCELLED']),
  payments: z.array(paymentSchema).optional().default([]),
});
export type Invoice = z.infer<typeof invoiceSchema>;
