'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { OrganizationProfileSchema, type OrganizationProfile } from '@/lib/types';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { useEffect, useState } from 'react';
import { Separator } from '../ui/separator';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

export const OrganizationProfileForm = () => {
  const { toast } = useToast();
  const [profile, setProfile] = useState<OrganizationProfile | null>(null);

  const form = useForm<OrganizationProfile>({
    resolver: zodResolver(OrganizationProfileSchema),
    defaultValues: {
      id: 'main-profile', // Use a fixed ID for the single profile
      companyName: '',
      address: '',
      gst: '',
      bankName: '',
      accountNumber: '',
      ifsc: '',
      logoUrl: '',
      signatureUrl: '',
    },
  });

  useEffect(() => {
    const fetchProfile = async () => {
        const firestore = getFirestore();
        const profileDocRef = doc(firestore, 'organization_profiles', 'main-profile');
        const docSnap = await getDoc(profileDocRef);
        if (docSnap.exists()) {
            const data = docSnap.data() as OrganizationProfile;
            setProfile(data);
            form.reset(data);
        }
    };
    fetchProfile();
  }, [form]);

  const onSubmit = async (data: OrganizationProfile) => {
    try {
        const firestore = getFirestore();
        const profileDocRef = doc(firestore, 'organization_profiles', 'main-profile');
        await setDoc(profileDocRef, data);
        toast({ title: "Organization profile updated!" });
    } catch (error) {
        toast({ variant: 'destructive', title: "Error saving profile." });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization Profile</CardTitle>
        <CardDescription>
          This information will be used on invoices and other official documents.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your Company Inc." {...field} />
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
                        <Input placeholder="Your Company's GSTIN" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Address</FormLabel>
                  <FormControl>
                    <Textarea placeholder="123 Business Rd, Suite 456, City, Country" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            <h3 className="text-lg font-medium">Bank Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                control={form.control}
                name="bankName"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Bank Name</FormLabel>
                    <FormControl>
                        <Input {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="accountNumber"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Account Number</FormLabel>
                    <FormControl>
                        <Input {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="ifsc"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>IFSC Code</FormLabel>
                    <FormControl>
                        <Input {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            
            <Separator />

             <h3 className="text-lg font-medium">Branding</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Logo URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/logo.png" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="signatureUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Signature Image URL</FormLabel>
                      <FormControl>
                        <Input placeholder="https://example.com/signature.png" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

            <div className="flex justify-end pt-4">
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};
