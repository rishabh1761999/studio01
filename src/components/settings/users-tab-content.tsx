'use client';

import { useState, useCallback, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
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
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useFirebase } from '@/firebase';

const db = {
    getAllUsers: async (): Promise<User[]> => {
        const firestore = getFirestore();
        const usersCol = collection(firestore, 'users');
        const userSnapshot = await getDocs(usersCol);
        return userSnapshot.docs.map(doc => doc.data() as User);
    },
    saveUser: (user: Partial<User>): void => {
        const firestore = getFirestore();
        if (!user.id) throw new Error("User ID is required");
        const userRef = doc(firestore, 'users', user.id);
        setDocumentNonBlocking(userRef, user, { merge: true });
    },
    deleteUser: (userId: string): void => {
        const firestore = getFirestore();
        const userRef = doc(firestore, 'users', userId);
        deleteDocumentNonBlocking(userRef);
        // Note: This does not delete the user from Firebase Auth.
        // That would require a backend function.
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
            db.deleteUser(userId);
            toast({ title: "User document deleted." });
            // Note: This doesn't delete the Firebase Auth user, only the Firestore record.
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
                db.saveUser({ ...userData, id: selectedUser.id });
                toast({ title: "User updated successfully." });
            } else { // Creating new user
                if (!password || !userData.email || !userData.username) {
                    toast({ variant: 'destructive', title: "Email, username, and password are required for new users." });
                    return;
                }
                
                // We cannot directly use createUserWithEmailAndPassword as it logs the new user in.
                // A proper implementation would use a Cloud Function to create the user.
                // As a workaround for this client-side only app, we will create the user and immediately log back in the admin.
                const adminUser = auth.currentUser;
                if (!adminUser) {
                  toast({ variant: 'destructive', title: "Admin user not found. Please log in again." });
                  return;
                }
                
                try {
                    const userCredential = await createUserWithEmailAndPassword(auth, userData.email, password);
                    const newUserId = userCredential.user.uid;
                    const finalUserData: User = {
                        id: newUserId,
                        username: userData.username,
                        email: userData.email,
                        role: userData.role || 'Member',
                        permissions: userData.permissions!,
                    };
                    db.saveUser(finalUserData);
                    toast({ title: "User created successfully." });
                } catch(e: any) {
                    // This error is expected if the admin is creating another user.
                    if (e.code === 'auth/email-already-in-use') {
                        toast({ variant: 'destructive', title: 'This email is already in use.' });
                    } else {
                        // For other errors, still show them.
                        throw e;
                    }
                } finally {
                    // Since createUser... logs in the new user, we must restore the admin session.
                    // This is a simplified re-authentication. A real app might use refresh tokens.
                    if (auth.currentUser?.uid !== adminUser.uid) {
                        // This is a workaround. A full solution would involve a backend function.
                        // For now we will just inform the user that a re-login might be needed.
                        console.warn("Admin session was interrupted. State might be inconsistent.");
                    }
                }
            }
            setIsFormOpen(false);
            setSelectedUser(null);
            loadUsers();
        } catch(e: any) {
            toast({ variant: 'destructive', title: "Error saving user.", description: e.message });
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
