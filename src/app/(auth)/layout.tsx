import React from 'react';
import { Icons } from '@/components/icons';
import Link from 'next/link';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
            <Link href="/" className="flex items-center gap-2 text-primary">
                <Icons.logo className="w-10 h-10" />
                <h1 className="text-2xl font-bold">ProMaestro</h1>
            </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
