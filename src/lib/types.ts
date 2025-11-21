import { z } from 'zod';

// This file will be removed in a future step as Supabase types are no longer needed.
// For now, we keep it to avoid breaking imports.
// The relevant schemas will be migrated to Firebase/Firestore types.

export const UserRoleSchema = z.enum(['Admin', 'Member']);

export const UserPermissionsSchema = z.object({
  canViewFinancials: z.boolean().default(false),
  canManageProjects: z.boolean().default(false),
  canManageCustomers: z.boolean().default(false),
});
export type UserPermissions = z.infer<typeof UserPermissionsSchema>;

export const ProfileSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().optional(),
  avatar_url: z.string().url().optional(),
  role: UserRoleSchema.default('Member'),
  permissions: UserPermissionsSchema.default({}),
});
export type Profile = z.infer<typeof ProfileSchema>;


export const CustomerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email(),
  phone: z.string().optional(),
  address: z.string().optional(),
  created_at: z.string().datetime().optional(),
});
export type Customer = z.infer<typeof CustomerSchema>;

export const InvoiceStatusSchema = z.enum(['Draft', 'Sent', 'Paid', 'Overdue']);

export const InvoiceSchema = z.object({
  id: z.string().uuid().optional(),
  invoice_number: z.string(),
  project_id: z.string().uuid(),
  amount: z.number().positive(),
  status: InvoiceStatusSchema.default('Draft'),
  due_date: z.date(),
  created_at: z.string().datetime().optional(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const ActivityStatusSchema = z.enum(['To Do', 'In Progress', 'Done']);

export const ActivitySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(3, 'Activity name must be at least 3 characters'),
  project_id: z.string().uuid(),
  status: ActivityStatusSchema.default('To Do'),
  due_date: z.date().optional(),
  completed_at: z.date().optional(),
  date_change_reason: z.string().optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const MilestoneSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(3, 'Milestone name must be at least 3 characters'),
    project_id: z.string().uuid(),
    due_date: z.date(),
    completed: z.boolean().default(false),
});
export type Milestone = z.infer<typeof MilestoneSchema>;

export const ProjectSchema = z.object({
  id: z.string().uuid().optional(),
  project_number: z.string().min(1, 'Project number is required'),
  name: z.string().min(3, 'Project name is required'),
  customer_id: z.string().uuid().optional(),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  created_at: z.string().datetime().optional(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const OrganizationProfileSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(2, 'Organization name is required'),
    address: z.string().optional(),
    logo_url: z.string().url().optional(),
    signature_url: z.string().url().optional(),
});
export type OrganizationProfile = z.infer<typeof OrganizationProfileSchema>;
