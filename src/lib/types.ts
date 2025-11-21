import { z } from 'zod';

export const PrioritySchema = z.enum(['High', 'Medium', 'Low']);
export type Priority = z.infer<typeof PrioritySchema>;

export const ActivityStatusSchema = z.enum(['To Do', 'In Progress', 'Done']);
export type ActivityStatus = z.infer<typeof ActivityStatusSchema>;

export const ActivitySchema = z.object({
    id: z.string(),
    name: z.string(),
    status: ActivityStatusSchema,
    currentDueDate: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()),
    originalDueDate: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()).optional(),
    actualDate: z.preprocess((arg) => {
        if (typeof arg == "string" || arg instanceof Date) return new Date(arg);
    }, z.date()).optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;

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
  projectNumber: z.string(),
  name: z.string(),
  description: z.string(),
  clientName: z.string().optional(),
  priority: PrioritySchema.optional(),
  status: z.string(),
  activities: z.array(ActivitySchema),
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
