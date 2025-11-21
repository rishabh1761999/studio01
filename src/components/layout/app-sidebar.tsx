'use client';

import Link from 'next/link';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Settings,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import { UserNav } from './user-nav';
import { Icons } from '@/components/icons';
import { useAuth } from '../auth/auth-provider';
import { cn } from '@/lib/utils';
import type { UserPermissions } from '@/lib/types';

const menuItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/projects', label: 'Projects', icon: Briefcase, permission: 'canManageProjects' },
  { href: '/customers', label: 'Customers', icon: Users, permission: 'canManageCustomers' },
  { href: '/settings', label: 'Settings', icon: Settings, permission: 'isAdmin' },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { profile } = useAuth();

  const hasPermission = (permission?: string) => {
    if (!permission || !profile) return true;
    if (profile.role === 'Admin') return true;
    if (permission === 'isAdmin') return false;
    return profile.permissions?.[permission as keyof UserPermissions];
  }

  return (
    <Sidebar className='border-r'>
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <Icons.logo className="w-8 h-8 text-primary" />
          <span className="font-semibold text-lg text-sidebar-foreground group-data-[state=collapsed]:hidden">ProMaestro</span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu>
          {menuItems.filter(item => hasPermission(item.permission)).map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))}
                tooltip={{children: item.label, side:'right'}}
                className="justify-start"
              >
                <Link href={item.href}>
                  <item.icon />
                  <span className='group-data-[state=collapsed]:hidden'>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className={cn("p-2", "group-data-[state=collapsed]:p-1")}>
        <UserNav />
      </SidebarFooter>
    </Sidebar>
  );
}
