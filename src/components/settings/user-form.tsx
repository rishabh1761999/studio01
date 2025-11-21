
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserSchema, UserPermissionsSchema, type User } from '@/lib/types';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '../ui/card';
import { Eye, EyeOff } from 'lucide-react';

interface UserFormProps {
  user: Partial<User> | null;
  onSave: (user: Partial<User>) => void;
  onCancel: () => void;
}

// We don't need a password field in this form anymore
// as the user sets their own password during signup.
const UserFormSchema = UserSchema.omit({ id: true });


export const UserForm = ({ user, onSave, onCancel }: UserFormProps) => {
  const form = useForm<Partial<User>>({
    resolver: zodResolver(UserFormSchema),
    defaultValues: {
      username: user?.username || '',
      email: user?.email || '',
      role: user?.role || 'Member',
      permissions: user?.permissions || UserPermissionsSchema.parse({}),
    },
  });

  const role = form.watch('role');

  const onSubmit = (data: Partial<User>) => {
    if (data.role === 'Admin') {
      data.permissions = {
        canManageCustomers: true,
        canManageProjects: true,
        canManageUsers: true,
        canViewFinancials: true,
        canUpdateActivityProgress: true,
        canManageActivities: true,
        canManageProjectCore: true
      };
    }
    onSave(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
         <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" {...field} />
              </FormControl>
               <FormDescription>The user will use this email to sign up.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Admin">Admin</SelectItem>
                  <SelectItem value="Member">Member</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {role === 'Member' && (
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Member Permissions</h3>
              <FormField
                control={form.control}
                name="permissions.canManageProjects"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Manage Projects</FormLabel>
                      <FormDescription>Can create, edit, and delete projects.</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="permissions.canManageCustomers"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Manage Customers</FormLabel>
                      <FormDescription>Can view, create, edit, and delete customers.</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="permissions.canViewFinancials"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>View Financials</FormLabel>
                      <FormDescription>Can view project hours and financial summaries.</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="permissions.canManageUsers"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Manage Users</FormLabel>
                      <FormDescription>Can create, edit, and delete other users.</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save User</Button>
        </div>
      </form>
    </Form>
  );
};
