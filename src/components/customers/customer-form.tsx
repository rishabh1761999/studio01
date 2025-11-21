'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { VendorSchema, type Vendor } from '@/lib/types';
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
import { useToast } from '@/hooks/use-toast';

// This is a mock DB call
const db = {
    saveVendor: async (vendor: Vendor) => {
        const vendors = JSON.parse(localStorage.getItem('vendors') || '[]');
        const index = vendors.findIndex((v: Vendor) => v.id === vendor.id);
        if (index > -1) {
            vendors[index] = vendor;
        } else {
            vendors.push(vendor);
        }
        localStorage.setItem('vendors', JSON.stringify(vendors));
        return vendor;
    }
}

interface VendorFormProps {
  vendor: Partial<Vendor> | null;
  onSave: () => void;
  onCancel: () => void;
}

export const CustomerForm = ({ vendor, onSave, onCancel }: VendorFormProps) => {
  const { toast } = useToast();
  const form = useForm<Vendor>({
    resolver: zodResolver(VendorSchema),
    defaultValues: vendor || {
      id: crypto.randomUUID(),
      companyName: '',
      gst: '',
      address: '',
      contactPerson: '',
      contactNumber: '',
      email: '',
    },
  });

  const onSubmit = async (data: Vendor) => {
    try {
        await db.saveVendor(data);
        toast({ title: `Customer ${vendor ? 'updated' : 'created'}.`});
        onSave();
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error saving customer.' });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="gst"
          render={({ field }) => (
            <FormItem>
              <FormLabel>GST Number</FormLabel>
              <FormControl>
                <Input {...field} value={field.value || ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Textarea {...field} value={field.value || ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="contactPerson"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Person</FormLabel>
              <FormControl>
                <Input {...field} value={field.value || ''}/>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="contactNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Number</FormLabel>
              <FormControl>
                <Input {...field} value={field.value || ''}/>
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
                <Input type="email" {...field} value={field.value || ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Form>
  );
};
