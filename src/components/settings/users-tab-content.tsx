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
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useFirebase } from '@/firebase';
import { createUser } from '@/ai/flows/create-user-flow';

const db = {
    getAllUsers: async (): Promise<User[]> => {
        const firestore = getFirestore();
        const usersCol = collection(firestore, 'users');
        const userSnapshot = await getDocs(usersCol);
        return userSnapshot.docs.map(doc => doc.data() as User);
    },
    saveUser: async (user: User): Promise<void> => {
        const firestore = getFirestore();
        if (!user.id) throw new Error("User ID is required");
        const userRef = doc(firestore, 'users', user.id);
        await setDoc(userRef, user, { merge: true });
    },
    deleteUser: async (userId: string): Promise<void> => {
        const firestore = getFirestore();
        const userRef = doc(firestore, 'users', userId);
        await deleteDoc(userRef);
        // Note: This does not delete the user from Firebase Auth.
        // A proper solution would use a backend function to delete the auth user as well.
    }
}


export const UsersTabContent = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const { toast } = useToast();
    const { auth } = useFirebase();

    const loadUsers = useCallback(async () => {
        const userList = await db.getAllUsers();
        setUsers(userList);
    }, []);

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
            await db.deleteUser(userId);
            toast({ title: "User document deleted." });
            // Note: This doesn't delete the Firebase Auth user, only the Firestore record.
            // A proper implementation would also call a backend function to delete the auth user.
            loadUsers();
        } catch (error) {
            toast({ variant: 'destructive', title: "Error deleting user." });
        }
    };
    
    const onFormSave = async (userData: Partial<User>, password?: string) => {
        if (!auth) {
            toast({ variant: 'destructive', title: 'Authentication service not available.' });
            return;
        }

        try {
            if (selectedUser?.id) { // Editing existing user
                const finalUserData: User = {
                    ...selectedUser,
                    ...userData,
                    permissions: userData.permissions as UserPermissions,
                };
                await db.saveUser(finalUserData);
                toast({ title: "User updated successfully." });

            } else { // Creating new user
                if (!password || !userData.email || !userData.username) {
                    toast({ variant: 'destructive', title: "Email, username, and password are required for new users." });
                    return;
                }
                
                // 1. Call the secure backend flow to create the auth user
                const newUserRecord = await createUser({
                    email: userData.email,
                    password: password,
                    displayName: userData.username,
                });

                // 2. Now save the user profile with permissions in Firestore
                const finalUserData: User = {
                    id: newUserRecord.uid,
                    username: userData.username,
                    email: userData.email,
                    role: userData.role || 'Member',
                    permissions: userData.permissions as UserPermissions,
                };
                await db.saveUser(finalUserData);
                
                // 3. If admin, add to admin roles collection
                if (finalUserData.role === 'Admin') {
                    const firestore = getFirestore();
                    const adminRoleRef = doc(firestore, 'roles_admin', finalUserData.id);
                    await setDoc(adminRoleRef, { isAdmin: true });
                }
                
                toast({ title: "User created successfully." });
            }
            setIsFormOpen(false);
            setSelectedUser(null);
            loadUsers();
        } catch(e: any) {
            console.error("Error saving user:", e);
            toast({ variant: "destructive", title: "Error saving user.", description: e.message });
        }
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>Create users and assign roles.</CardDescription>
                </div>
                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleAddNew}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add User
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{selectedUser ? 'Edit User' : 'Create New User'}</DialogTitle>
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
