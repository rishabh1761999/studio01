'use client';

import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Download, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export const DataManagementTabContent = () => {
    const importFileInputRef = React.useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const handleExport = async () => {
        try {
          const dataToExport: Record<string, any> = {};
          const keys = ['projects', 'vendors', 'users', 'organizationProfile'];
          keys.forEach(key => {
            const item = localStorage.getItem(key);
            if(item) {
                dataToExport[key] = JSON.parse(item);
            }
          });

          const data = JSON.stringify(dataToExport, null, 2);
          const blob = new Blob([data], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `project-planner-backup-${new Date().toISOString().split('T')[0]}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast({ title: "Data exported successfully!" });
        } catch (error) {
          console.error("Failed to export data:", error);
          toast({ variant: 'destructive', title: "Error exporting data" });
        }
      };
    
      const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
    
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const jsonString = e.target?.result as string;
            const importedData = JSON.parse(jsonString);
            
            // This is a destructive import
            localStorage.clear();

            Object.keys(importedData).forEach(key => {
                localStorage.setItem(key, JSON.stringify(importedData[key]));
            });

            toast({ title: "Data imported successfully! Reloading..." });
            
            setTimeout(() => {
                window.location.reload();
            }, 1000);

          } catch (error) {
            console.error("Failed to import data:", error);
            toast({ variant: 'destructive', title: "Error importing data", description: "Please ensure it's a valid backup file." });
          }
        };
        reader.readAsText(file);
        
        if(importFileInputRef.current) {
            importFileInputRef.current.value = '';
        }
      };
    
    return (
        <Card>
            <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <CardDescription>Backup or restore your application data.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div>
                    <h3 className="font-semibold">Export Data</h3>
                    <p className="text-sm text-muted-foreground">Download a backup of all your data (projects, customers, users, etc.) as a JSON file.</p>
                    <Button variant="outline" className="mt-2" onClick={handleExport}><Download className="mr-2 h-4 w-4" /> Export All Data</Button>
                </div>
                <Separator />
                <div>
                    <h3 className="font-semibold">Import Data</h3>
                    <p className="text-sm text-muted-foreground">Restore data from a backup file. This will overwrite all existing data.</p>
                    <Button variant="outline" className="mt-2" onClick={() => importFileInputRef.current?.click()}><Upload className="mr-2 h-4 w-4" /> Import Data</Button>
                    <input type="file" ref={importFileInputRef} className="hidden" accept=".json" onChange={handleImport} />
                </div>
            </CardContent>
        </Card>
    )
}
