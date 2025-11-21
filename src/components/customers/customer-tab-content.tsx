'use client';

import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';
import type { Vendor } from '@/lib/types';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DeleteConfirmationDialog } from '@/components/shared/delete-confirmation-dialog';
import { CustomerForm } from './customer-form';
import { Download, Edit, FileUp, PlusCircle, Trash2, Upload } from 'lucide-react';

const initialVendors: Vendor[] = [
    { id: '1', companyName: 'Client A', contactPerson: 'John Doe', email: 'john.doe@clienta.com' }
];

export const CustomerTabContent = () => {
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedVendor, setSelectedVendor] = useState<Partial<Vendor> | null>(null);
    const { toast } = useToast();
    const importCustomerInputRef = useRef<HTMLInputElement>(null);
    const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
    
    // Mock user with permissions
    const canManageCustomers = true;

    const loadVendors = () => {
        try {
            const storedVendors = localStorage.getItem("vendors");
            if (storedVendors) {
                setVendors(JSON.parse(storedVendors));
            } else {
                localStorage.setItem("vendors", JSON.stringify(initialVendors));
                setVendors(initialVendors);
            }
        } catch (error) {
            console.error("Failed to load vendors:", error);
            setVendors(initialVendors);
        }
    };

    useEffect(() => {
        loadVendors();
    }, []);

    const handleEdit = (vendor: Vendor) => {
        if (!canManageCustomers) { toast({ variant: 'destructive', title: 'Permission Denied'}); return; }
        setSelectedVendor(vendor);
        setIsFormOpen(true);
    };

    const handleAddNew = () => {
        if (!canManageCustomers) { toast({ variant: 'destructive', title: 'Permission Denied'}); return; }
        setSelectedVendor({ id: crypto.randomUUID() });
        setIsFormOpen(true);
    };

    const handleDelete = async (vendorId: string) => {
        if (!canManageCustomers) { toast({ variant: 'destructive', title: 'Permission Denied'}); return; }
        try {
            const updatedVendors = vendors.filter(v => v.id !== vendorId);
            localStorage.setItem("vendors", JSON.stringify(updatedVendors));
            setVendors(updatedVendors);
            toast({ title: "Customer deleted." });
        } catch (error) {
            console.error("Failed to delete vendor:", error);
            toast({ variant: 'destructive', title: "Error deleting customer." });
        }
    };
    
    const onFormSave = (savedVendor: Vendor) => {
        const isNew = !vendors.some(v => v.id === savedVendor.id);
        let updatedVendors;
        if (isNew) {
            updatedVendors = [...vendors, savedVendor];
        } else {
            updatedVendors = vendors.map(v => v.id === savedVendor.id ? savedVendor : v);
        }
        localStorage.setItem("vendors", JSON.stringify(updatedVendors));
        setVendors(updatedVendors);
        
        setIsFormOpen(false);
        setSelectedVendor(null);
        toast({ title: `Customer ${isNew ? 'added' : 'updated'}.` });
    };

    const handleExportCustomers = () => {
        const header = ["Company Name", "GST Number", "Address", "Contact Person", "Contact Number", "Email ID"];
        const data = vendors.map(v => [
            v.companyName,
            v.gst || '',
            v.address || '',
            v.contactPerson || '',
            v.contactNumber || '',
            v.email || ''
        ]);

        const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Customers');
        XLSX.writeFile(wb, 'Customer_List.xlsx');
        toast({ title: "Customers exported successfully." });
    };

    const handleDownloadCustomerTemplate = () => {
        const templateData = [
            ["Company Name", "GST Number", "Address", "Contact Person", "Contact Number", "Email ID"]
        ];
        const ws = XLSX.utils.aoa_to_sheet(templateData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Customers');
        XLSX.writeFile(wb, 'Customer_Bulk_Upload_Template.xlsx');
    };

    const handleImportCustomers = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (!canManageCustomers) { toast({ variant: 'destructive', title: 'Permission Denied'}); return; }
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

                const newVendors: Vendor[] = json.slice(1).map((row: any[]) => {
                    if (!row[0]) return null; // Company name is required
                    return {
                        id: crypto.randomUUID(),
                        companyName: row[0] || '',
                        gst: row[1] || '',
                        address: row[2] || '',
                        contactPerson: row[3] || '',
                        contactNumber: row[4] || '',
                        email: row[5] || '',
                    };
                }).filter(Boolean) as Vendor[];

                if (newVendors.length > 0) {
                    const updatedVendors = [...vendors, ...newVendors];
                    localStorage.setItem("vendors", JSON.stringify(updatedVendors));
                    setVendors(updatedVendors);
                    toast({ title: `${newVendors.length} customers imported successfully!` });
                    setIsImportDialogOpen(false);
                } else {
                    toast({ variant: 'destructive', title: "No valid customers found in the file." });
                }

            } catch (error) {
                console.error("Failed to parse customer file:", error);
                toast({ variant: 'destructive', title: 'Error processing file', description: 'Please ensure it is a valid Excel file.' });
            } finally {
                if (importCustomerInputRef.current) {
                    importCustomerInputRef.current.value = '';
                }
            }
        };
        reader.readAsArrayBuffer(file);
    };

    return (
        <>
            <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Bulk Import Customers / Clients</DialogTitle>
                        <DialogDescription>Upload an Excel file (.xlsx) to add multiple customers/clients at once.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <p className="text-sm text-muted-foreground">
                            Follow these steps to import in bulk:
                        </p>
                        <ol className="list-decimal list-inside text-sm space-y-2">
                            <li>Download the Excel template to see the required column format.</li>
                            <li>Fill out the template with your customer/client details. Only "Company Name" is required.</li>
                            <li>Save the file and upload it here.</li>
                        </ol>
                        <div className="flex gap-2 pt-4">
                            <Button variant="outline" onClick={handleDownloadCustomerTemplate}>
                                <Download className="mr-2 h-4 w-4" />
                                Download Template
                            </Button>
                            <Button onClick={() => importCustomerInputRef.current?.click()}>
                                <FileUp className="mr-2 h-4 w-4" />
                                Upload File
                            </Button>
                            <input type="file" ref={importCustomerInputRef} className="hidden" accept=".xlsx" onChange={handleImportCustomers} />
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
                  <p className="text-muted-foreground">
                    Manage your customers here.
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                    {canManageCustomers && (
                        <>
                        <Button variant="outline" onClick={handleExportCustomers} disabled={vendors.length === 0}>
                            <Download className="mr-2 h-4 w-4" /> Export
                        </Button>
                        <Button variant="outline" onClick={() => setIsImportDialogOpen(true)}>
                            <Upload className="mr-2 h-4 w-4" /> Import
                        </Button>
                        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                            <DialogTrigger asChild>
                                <Button onClick={handleAddNew}>
                                    <PlusCircle className="mr-2 h-4 w-4" /> Add New
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{selectedVendor?.companyName ? 'Edit Customer / Client' : 'Add New Customer / Client'}</DialogTitle>
                                </DialogHeader>
                                <CustomerForm vendor={selectedVendor} onSave={onFormSave} onCancel={() => setIsFormOpen(false)} />
                            </DialogContent>
                        </Dialog>
                        </>
                    )}
                </div>
            </div>
            
            <div className="mt-6">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Company Name</TableHead>
                            <TableHead>Contact Person</TableHead>
                            <TableHead>Email</TableHead>
                            {canManageCustomers && <TableHead>Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {vendors.map((vendor) => (
                            <TableRow key={vendor.id}>
                                <TableCell>{vendor.companyName}</TableCell>
                                <TableCell>{vendor.contactPerson}</TableCell>
                                <TableCell>{vendor.email}</TableCell>
                                {canManageCustomers && (
                                <TableCell>
                                  <div className="flex gap-2">
                                    <Button variant="ghost" size="icon" onClick={() => handleEdit(vendor)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon">
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <DeleteConfirmationDialog onConfirm={() => handleDelete(vendor.id)} />
                                    </AlertDialog>
                                  </div>
                                </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                {vendors.length === 0 && <p className="text-center text-muted-foreground p-8">No customers or clients added yet.</p>}
            </div>
        </>
    )
};
