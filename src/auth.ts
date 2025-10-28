// auth.ts
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user }) {
      try {
        console.log('NextAuth signIn: Processing user:', user.email);

        const existing = await prisma.user.findUnique({
          where: { email: user.email! },
        });

        if (!existing) {
          console.log('NextAuth signIn: Creating new user for:', user.email);

          // Check if there's a pending verification
          const pendingVerify = await prisma.verification.findFirst({
            where: { email: user.email!, verified: false },
          });

          if (pendingVerify) {
            console.log('NextAuth signIn: Pending verification found, blocking sign in');
            throw new Error("Please verify your email first.");
          }

          // Create new user
          await prisma.user.create({
            data: {
              name: user.name || user.email!.split('@')[0],
              email: user.email!,
              password: "", // No password for OAuth
              avatar: user.image || null,
              provider: "google",
              role: "USER"
            },
          });

          console.log('NextAuth signIn: User created successfully:', user.email);
        } else {
          console.log('NextAuth signIn: User already exists:', user.email);
        }

        return true;
      } catch (error) {
        console.error('NextAuth signIn error:', error);
        throw error;
      }
    },

    async jwt({ token, user, account }) {
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
          select: { id: true, role: true, avatar: true }
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.picture = dbUser.avatar;
        }

        // Store the user's image from OAuth provider if not already in DB
        if (account?.provider === 'google' && user.image && !dbUser?.avatar) {
          // Update user with avatar if it's missing
          await prisma.user.update({
            where: { email: user.email! },
            data: { avatar: user.image }
          });
          token.picture = user.image;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token.id && token.role) {
        session.user.id = token.id as string;
        (session.user as unknown as { role: 'USER' | 'ADMIN' }).role = token.role as 'USER' | 'ADMIN';

        // Include the user's image in the session
        if (token.picture) {
          session.user.image = token.picture as string;
        }
      }
      return session;
    },
  },
});
