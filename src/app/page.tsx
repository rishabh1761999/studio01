
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Settings,
  LogOut,
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { DashboardContent } from '@/components/dashboard/dashboard-content';
import { ProjectsTabContent } from '@/components/projects/projects-tab-content';
import { CustomerTabContent } from '@/components/customers/customer-tab-content';
import { SettingsContent } from '@/components/settings/settings-content';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { type Project, type Vendor } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/components/auth/auth-provider';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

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


export default function ProjectsPage() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { user, logout } = useAuth();

  const [sortBy, setSortBy] = useState<keyof Project | 'priority'>('priority');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');


  const loadProjects = useCallback(async () => {
    const firestore = getFirestore();
    const projectsCol = collection(firestore, 'projects');
    const projectSnapshot = await getDocs(projectsCol);
    const projectList = projectSnapshot.docs.map(doc => {
      const data = doc.data();
      const convertedData = convertTimestampsToDates(data);
      return {
        ...convertedData,
        id: doc.id,
      } as Project;
    });
    setProjects(projectList);
  }, []);

  const loadVendors = useCallback(async () => {
    const firestore = getFirestore();
    const vendorsCol = collection(firestore, 'vendors');
    const vendorSnapshot = await getDocs(vendorsCol);
    const vendorList = vendorSnapshot.docs.map(doc => doc.data() as Vendor);
    setVendors(vendorList);
  }, []);


  useEffect(() => {
    const loadData = async () => {
        setIsLoading(true);
        await Promise.all([loadProjects(), loadVendors()]);
        setIsLoading(false);
    }
    if (user) {
      loadData();
    }
  }, [user, loadProjects, loadVendors]);

  const handleProjectClick = (projectId: string) => {
    router.push(`/projects/${projectId}`);
  };

  const handleSortChange = (field: keyof Project | 'priority', direction: 'asc' | 'desc') => {
    setSortBy(field);
    setSortDirection(direction);
  };


  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardContent 
                  projects={projects}
                  onProjectClick={handleProjectClick}
                  onSortChange={handleSortChange}
                  sortBy={sortBy}
                  sortDirection={sortDirection}
                  onProjectUpdate={loadProjects}
                />;
      case 'projects':
        return <ProjectsTabContent 
                  projects={projects}
                  isLoading={isLoading}
                  loadProjects={loadProjects}
               />;
      case 'customers':
        return <CustomerTabContent 
                  loadVendors={loadVendors}
                  vendors={vendors}
                />;
      case 'settings':
        return <SettingsContent />;
      default:
        return <DashboardContent 
                  projects={projects}
                  onProjectClick={handleProjectClick}
                  onSortChange={handleSortChange}
                  sortBy={sortBy}
                  sortDirection={sortDirection}
                  onProjectUpdate={loadProjects}
                />;
    }
  };
  
  if (!user) {
    return null; // Or a loading spinner, this is handled by AuthProvider redirect
  }
  
  return (
    <SidebarProvider>
    <div className="flex min-h-screen bg-background">
      <Sidebar className='border-r bg-sidebar text-sidebar-foreground'>
        <SidebarHeader className="p-4">
          <Link href="/" className="flex items-center gap-2">
            <Icons.logo className="w-8 h-8 text-white" />
            <span className="font-semibold text-lg text-sidebar-foreground group-data-[state=collapsed]:hidden">ProMaestro</span>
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
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton onClick={logout} className="justify-start">
                        <LogOut />
                        <span className='group-data-[state=collapsed]:hidden'>Logout</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
            <div className="flex items-center gap-2 group-data-[state=expanded]:border-t group-data-[state=expanded]:border-sidebar-border group-data-[state=expanded]:pt-2 mt-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col group-data-[state=collapsed]:hidden">
                <span className="text-sm font-semibold">{user.username}</span>
              </div>
            </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
            <SidebarTrigger className="md:hidden"/>
            <div className="w-full flex-1 flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-semibold capitalize">{activeSection}</h1>
              </div>
               {activeSection === 'dashboard' && (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium text-muted-foreground">Sort by:</span>
                  <Select value={sortBy} onValueChange={(value) => handleSortChange(value as keyof Project, sortDirection)}>
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Sort projects" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="priority">Priority</SelectItem>
                        <SelectItem value="projectNumber">Project Number</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={sortDirection} onValueChange={(value) => handleSortChange(sortBy, value as 'asc' | 'desc')}>
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Order" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="asc">Ascending</SelectItem>
                        <SelectItem value="desc">Descending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
            {renderContent()}
        </main>
      </SidebarInset>
    </div>
    </SidebarProvider>
  );
}

    