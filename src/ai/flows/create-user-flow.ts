'use server';
/**
 * @fileOverview A Genkit flow for creating a Firebase user from the backend.
 * This is necessary to allow administrators to create users without session conflicts.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import * as admin from 'firebase-admin';

const CreateUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string(),
});
export type CreateUserInput = z.infer<typeof CreateUserInputSchema>;

const CreateUserOutputSchema = z.object({
  uid: z.string(),
  email: z.string(),
  displayName: z.string(),
});
export type CreateUserOutput = z.infer<typeof CreateUserOutputSchema>;

function initializeFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin.app();
  }
  // These credentials will be automatically picked up by the Firebase Admin SDK
  // when deployed to a Google Cloud environment like Firebase App Hosting.
  // For local development, you need to set up Google Application Default Credentials.
  return admin.initializeApp();
}

export async function createUser(input: CreateUserInput): Promise<CreateUserOutput> {
  return createUserFlow(input);
}

const createUserFlow = ai.defineFlow(
  {
    name: 'createUserFlow',
    inputSchema: CreateUserInputSchema,
    outputSchema: CreateUserOutputSchema,
  },
  async (input) => {
    initializeFirebaseAdmin();

    try {
      const userRecord = await admin.auth().createUser({
        email: input.email,
        password: input.password,
        displayName: input.displayName,
      });

      return {
        uid: userRecord.uid,
        email: userRecord.email || '',
        displayName: userRecord.displayName || '',
      };
    } catch (error: any) {
      console.error('Error creating user with Admin SDK:', error);
      // Re-throw a more generic error to the client to avoid leaking implementation details.
      throw new Error(`Failed to create user: ${error.message}`);
    }
  }
);
