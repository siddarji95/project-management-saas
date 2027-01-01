import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { getDb } from "@/lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  session: { strategy: "jwt" },
  callbacks: {
    /**
     * Allows GitHub sign-in and synchronizes the account's profile with the local user record.
     * @returns Whether the account may sign in.
     */
    async signIn({ user, account }) {
      if (!account || account.provider !== "github") return false;
      const profile = { name: user.name ?? null, email: user.email ?? null, image: user.image ?? null };
      await getDb().user.upsert({
        where: { githubId: account.providerAccountId },
        create: { githubId: account.providerAccountId, ...profile },
        update: profile,
      });
      return true;
    },
    /**
     * Adds the local user ID to the session token when a GitHub account signs in.
     * @returns The updated token.
     */
    async jwt({ token, account }) {
      if (account?.provider === "github") {
        const user = await getDb().user.findUnique({
          where: { githubId: account.providerAccountId },
          select: { id: true },
        });
        if (!user) throw new Error("GitHub user was not found.");
        token.userId = user.id;
      }
      return token;
    },
    /**
     * Exposes the local user ID on the session.
     * @returns The session with its user ID.
     * @throws If the token does not contain a user ID.
     */
    session({ session, token }) {
      if (typeof token.userId !== "string") {
        throw new Error("Session is missing a user ID");
      }
      session.user.id = token.userId;
      return session;
    },
  },
});
