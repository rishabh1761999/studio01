'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UsersTabContent } from './users-tab-content';
import { OrganizationProfileForm } from './organization-profile-form';
import { DataManagementTabContent } from './data-management-tab';

export const SettingsContent = () => {
    // For now, assume the user has permissions.
    const canManageUsers = true;

    if (!canManageUsers) {
        return (
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground mt-2">You do not have permission to view this page.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
              <p className="text-muted-foreground">
                Manage users, organization profile, and data.
              </p>
            </div>
            <Tabs defaultValue="users" className="w-full">
                <TabsList>
                    <TabsTrigger value="users">Users & Permissions</TabsTrigger>
                    <TabsTrigger value="profile">Organization Profile</TabsTrigger>
                    <TabsTrigger value="data">Data Management</TabsTrigger>
                </TabsList>
                <TabsContent value="users" className="mt-6">
                    <UsersTabContent />
                </TabsContent>
                <TabsContent value="profile" className="mt-6">
                    <OrganizationProfileForm />
                </TabsContent>
                <TabsContent value="data" className="mt-6">
                    <DataManagementTabContent />
                </TabsContent>
            </Tabs>
        </div>
    )
}
