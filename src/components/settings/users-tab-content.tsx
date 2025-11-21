'use client';

import { useState, useCallback, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { User, UserPermissions } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { UserForm } from '@/components/settings/user-form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DeleteConfirmationDialog } from '@/components/shared/delete-confirmation-dialog';
import { Edit, PlusCircle, Trash2 } from 'lucide-react';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { db } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';


export const UsersTabContent = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const { toast } = useToast();
    const { auth } = useFirebase();

    const loadUsers = useCallback(async () => {
        try {
            const userList = await db.getAllUsers();
            setUsers(userList);
        } catch (error) {
            console.error("Failed to load users:", error);
            toast({ variant: 'destructive', title: 'Error loading users.' });
        }
    }, [toast]);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const handleAddNew = () => {
        setSelectedUser(null);
        setIsFormOpen(true);
    };

    const handleEdit = (user: User) => {
        setSelectedUser(user);
        setIsFormOpen(true);
    };

    const handleDelete = async (userId: string) => {
        try {
            // This would be more complex in a real app, involving backend functions
            // to delete the auth user as well. For now, we just delete the firestore doc.
            await db.deleteUser(userId);
            toast({ title: "User document deleted." });
            loadUsers();
        } catch (error) {
            toast({ variant: 'destructive', title: "Error deleting user." });
        }
    };
    
    const onFormSave = async (userData: Partial<User>, password?: string) => {
        const firestore = getFirestore();
        if (!auth) {
            toast({ variant: 'destructive', title: 'Authentication service not available.' });
            return;
        }

        try {
             if (selectedUser) { // Editing existing user
                const finalUserData: User = {
                    ...selectedUser,
                    ...userData,
                    id: selectedUser.id,
                    username: selectedUser.username,
                    email: selectedUser.email,
                    role: userData.role!,
                    permissions: userData.permissions as UserPermissions,
                };
                
                const batch = writeBatch(firestore);
                const userRef = doc(firestore, 'users', finalUserData.id);
                batch.update(userRef, {
                    role: finalUserData.role,
                    permissions: finalUserData.permissions,
                });

                const adminRoleRef = doc(firestore, 'roles_admin', finalUserData.id);
                if (finalUserData.role === 'Admin') {
                    batch.set(adminRoleRef, { isAdmin: true });
                } else {
                    batch.delete(adminRoleRef);
                }

                await batch.commit();
                toast({ title: "User updated successfully." });

            } else { // Creating new user
                if (!userData.email || !userData.username) {
                    toast({ variant: 'destructive', title: "Email and username are required for new users." });
                    return;
                }
                
                // IMPORTANT: In a real app, you would use a backend function to create the Auth user.
                // For this UI, we are creating the Firestore document first. The user will be created
                // in Auth when they first sign up with the email provided.
                
                const newUserId = uuidv4(); // Generate a new UUID for the user
                const finalUserData: User = {
                    id: newUserId,
                    username: userData.username,
                    email: userData.email,
                    role: userData.role || 'Member',
                    permissions: userData.permissions as UserPermissions,
                };

                const userRef = doc(firestore, 'users', finalUserData.id);
                await setDoc(userRef, finalUserData);

                if (finalUserData.role === 'Admin') {
                    const adminRoleRef = doc(firestore, 'roles_admin', finalUserData.id);
                    await setDoc(adminRoleRef, { isAdmin: true });
                }
                
                toast({ title: "User profile created.", description: "User can now sign up with the provided email." });
            }

            setIsFormOpen(false);
            setSelectedUser(null);
            loadUsers();

        } catch(e: any) {
            console.error("Error saving user:", e);
            const description = e.message.includes('permission-denied') 
                ? "Permission Denied. You might not have the required admin rights."
                : e.message;
            toast({ variant: "destructive", title: "Error saving user.", description: description });
        }
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>Create user profiles and assign roles. Users will need to complete signup with the email you provide.</CardDescription>
                </div>
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleAddNew}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add User
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{selectedUser ? 'Edit User' : 'Create New User Profile'}</DialogTitle>
                        </DialogHeader>
                        <UserForm user={selectedUser} onSave={onFormSave} onCancel={() => setIsFormOpen(false)} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Username</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map((user) => (
                            <TableRow key={user.id}>
                                <TableCell>{user.username}</TableCell>
                                <TableCell>{user.email}</TableCell>
                                <TableCell><Badge variant={user.role === 'Admin' ? 'destructive' : 'secondary'}>{user.role}</Badge></TableCell>
                                <TableCell>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(user)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        {users.length > 1 && ( // Prevent deleting the last user
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <DeleteConfirmationDialog onConfirm={() => handleDelete(user.id)} />
                                            </AlertDialog>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
};
