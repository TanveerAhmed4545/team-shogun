import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import dbConnect from "./db";
import User from "@/models/User";
import mongoose from "mongoose";

async function loadAccount(id) {
  const noAccess = (status) => ({ role: "member", status });
  if (!mongoose.Types.ObjectId.isValid(id)) return noAccess("deleted");
  try {
    if (!(await dbConnect())) return noAccess("unverified");
    const account = await User.findById(id).select("name email role status avatar").lean();
    if (!account) return noAccess("deleted");
    const { name, email, role, status, avatar } = account;
    return { name, email, role, status, avatar };
  } catch (error) {
    console.error("Could not verify the session:", error.message);
    return noAccess("unverified"); // fail closed, without destroying the login cookie
  }
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "tanveer@gmail.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        await dbConnect();

        const user = await User.findOne({ email: credentials.email.toLowerCase().trim() });

        if (!user) {
          throw new Error("Invalid email or password");
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.password);

        if (!isPasswordValid) {
          throw new Error("Invalid email or password");
        }

        if (user.status !== "active") {
          throw new Error("Your account is not active. Please wait for admin approval.");
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          avatar: user.avatar,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      // Read on every request: a browser can send anything to useSession().update(), and a
      // suspended or deleted account must lose access immediately, not when its token expires
      Object.assign(token, await loadAccount(token.id));
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.status = token.status;
        session.user.avatar = token.avatar;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
