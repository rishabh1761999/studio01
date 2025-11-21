'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <SidebarTrigger className="md:hidden"/>
        <div className="w-full flex-1">
          {/* Breadcrumbs or Search can go here */}
        </div>
    </header>
  );
}
