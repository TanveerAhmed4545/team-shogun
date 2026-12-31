import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import dbConnect from "./db";
import User from "@/models/User";
import mongoose from "mongoose";
import { checkRateLimit, clientIp } from "@/lib/utils/rate-limit";

// Compared against when the email is unknown, so both cases take equally long
const DUMMY_HASH = bcrypt.hashSync("no such account", 10);
const LOGIN_WINDOW = 15 * 60 * 1000;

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
        email: { label: "Email", type: "email", placeholder: "you@example.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        await dbConnect();

        const email = String(credentials.email).toLowerCase().trim();
        const ip = clientIp(req?.headers);
        // The per-account limit is higher, so a stranger cannot easily lock someone out
        const allowed = await Promise.all([
          checkRateLimit(`login:${email}:${ip}`, 10, LOGIN_WINDOW),
          checkRateLimit(`login-ip:${ip}`, 50, LOGIN_WINDOW),
          checkRateLimit(`login-account:${email}`, 100, LOGIN_WINDOW),
        ]);
        if (allowed.includes(false)) {
          throw new Error("Too many login attempts. Please try again in 15 minutes.");
        }

        const user = await User.findOne({ email });
        const isPasswordValid = await bcrypt.compare(String(credentials.password), user?.password || DUMMY_HASH);

        if (!user || !isPasswordValid) {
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
