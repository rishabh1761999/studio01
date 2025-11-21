'use client';

import { Header } from '@/components/layout/header';
import { SidebarProvider } from '@/components/ui/sidebar';
import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Settings,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { DashboardContent } from '@/components/dashboard/dashboard-content';
import { ProjectsTabContent } from '@/components/projects/projects-tab-content';
import { CustomerTabContent } from '@/components/customers/customer-tab-content';
import { SettingsContent } from '@/components/settings/settings-content';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

// Placeholder for auth context
const useAuth = () => ({
  user: {
    email: 'admin@enggdesign.in',
    initials: 'N',
    permissions: {
      canManageCustomers: true,
      canManageUsers: true,
    }
  }
});


export default function DashboardPage() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const { user } = useAuth();

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardContent userEmail={user.email} />;
      case 'projects':
        return <ProjectsTabContent />;
      case 'customers':
        return <CustomerTabContent />;
      case 'settings':
        return <SettingsContent />;
      default:
        return <DashboardContent userEmail={user.email}/>;
    }
  };
  
  return (
    <SidebarProvider>
        <div className="flex min-h-screen bg-background">
          <Sidebar className='border-r bg-sidebar text-sidebar-foreground'>
            <SidebarHeader className="p-4">
              <Link href="/" className="flex items-center gap-2">
                <Icons.logo className="w-8 h-8 text-white" />
                <span className="font-semibold text-lg text-sidebar-foreground group-data-[state=collapsed]:hidden">Project Planner</span>
              </Link>
            </SidebarHeader>
            <SidebarContent className="p-2">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setActiveSection('dashboard')}
                    isActive={activeSection === 'dashboard'}
                    tooltip={{children: 'Dashboard', side:'right'}}
                    className="justify-start data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                  >
                    <LayoutDashboard />
                    <span className='group-data-[state=collapsed]:hidden'>Dashboard</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    onClick={() => setActiveSection('projects')}
                    isActive={activeSection === 'projects'}
                    tooltip={{children: 'Projects', side:'right'}}
                    className="justify-start data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                  >
                    <Briefcase />
                    <span className='group-data-[state=collapsed]:hidden'>Projects</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {user.permissions.canManageCustomers && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={() => setActiveSection('customers')}
                      isActive={activeSection === 'customers'}
                      tooltip={{children: 'Customers / Clients', side:'right'}}
                      className="justify-start data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                    >
                      <Users />
                      <span className='group-data-[state=collapsed]:hidden'>Customers / Clients</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
                {user.permissions.canManageUsers && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={() => setActiveSection('settings')}
                      isActive={activeSection === 'settings'}
                      tooltip={{children: 'Settings', side:'right'}}
                      className="justify-start data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground"
                    >
                      <Settings />
                      <span className='group-data-[state=collapsed]:hidden'>Settings</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarContent>
            <SidebarFooter className='p-2 mt-auto'>
                <div className="flex items-center gap-2 group-data-[state=expanded]:border-t group-data-[state=expanded]:border-sidebar-border group-data-[state=expanded]:pt-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{user.initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col group-data-[state=collapsed]:hidden">
                     <Button variant='ghost' className='text-sidebar-foreground p-0 h-auto justify-start font-medium'>Logout</Button>
                  </div>
                </div>
            </SidebarFooter>
          </Sidebar>
            <div className="flex flex-1 flex-col">
                <Header />
                <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
                    {renderContent()}
                </main>
            </div>
        </div>
    </SidebarProvider>
  );
}
