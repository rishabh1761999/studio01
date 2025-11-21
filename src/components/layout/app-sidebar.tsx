'use client';

import Link from 'next/link';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui/sidebar';
import { usePathname } from 'next/navigation';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';


export function AppSidebar({children}: {children: React.ReactNode}) {
  const pathname = usePathname();

  return (
    <Sidebar className='border-r'>
      <SidebarHeader className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <Icons.logo className="w-8 h-8 text-primary" />
          <span className="font-semibold text-lg text-sidebar-foreground group-data-[state=collapsed]:hidden">ProMaestro</span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="p-2">
        {children}
      </SidebarContent>
      <SidebarFooter className={cn("p-2", "group-data-[state=collapsed]:p-1")}>
        {/* UserNav removed */}
      </SidebarFooter>
    </Sidebar>
  );
}
