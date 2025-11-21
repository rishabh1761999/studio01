import { z } from 'zod';

export const PrioritySchema = z.enum(['High', 'Medium', 'Low']);
export type Priority = z.infer<typeof PrioritySchema>;

export const ActivityStatusSchema = z.enum(['To Do', 'In Progress', 'Done']);
export type ActivityStatus = z.infer<typeof ActivityStatusSchema>;

export const ActivitySchema = z.object({
    id: z.string(),
    name: z.string().min(1, "Activity name is required"),
    accountable: z.string().min(1, "Accountable person is required"),
    currentDueDate: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date({ required_error: 'A due date is required.' })),
    originalDueDate: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()).optional(),
    actualDate: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()).optional(),
    status: ActivityStatusSchema.default('To Do'),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const PaymentMilestoneSchema = z.object({
    id: z.string(),
    title: z.string().min(1, "Milestone title is required"),
    amount: z.coerce.number().min(0, "Amount must be positive"),
    activityId: z.string().min(1, "You must link an activity"),
});
export type PaymentMilestone = z.infer<typeof PaymentMilestoneSchema>;


export const TimeLogSchema = z.object({
    id: z.string(),
    userId: z.string(),
    hours: z.number(),
    date: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()),
    description: z.string(),
});
export type TimeLog = z.infer<typeof TimeLogSchema>;


export const ProjectSchema = z.object({
  id: z.string(),
  projectNumber: z.string().min(1, "Project Number is required"),
  name: z.string(),
  description: z.string().min(1, "Description is required"),
  clientName: z.string().min(1, "Client Name is required"),
  startDate: z.preprocess((arg) => {
    if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date({ required_error: 'A start date is required.' })).optional(),
  poNumber: z.string().optional(),
  poAmount: z.coerce.number().optional(),
  projectedHours: z.coerce.number().optional(),
  currency: z.enum(['INR', 'USD']).optional(),
  priority: PrioritySchema.default('Medium'),
  status: z.string().default('Not Started'),
  activities: z.array(ActivitySchema).max(80, "You can add a maximum of 80 activities"),
  paymentMilestones: z.array(PaymentMilestoneSchema).optional().default([]),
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
});
export type UserPermissions = z.infer<typeof UserPermissionsSchema>;

export const UserRoleSchema = z.enum(['Admin', 'Member']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserSchema = z.object({
    id: z.string(),
    username: z.string().min(1, "Username is required"),
    password: z.string().min(1, "Password is required"),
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
