"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { io as ClientIO, Socket } from "socket.io-client";
import { useSession } from "next-auth/react";

type SocketContextType = {
  socket: Socket | null;
  isConnected: boolean;
};

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { data: session } = useSession();
  const user = session?.user as { id?: string; role?: string; status?: string } | undefined;
  // reconnect only when the identity or its rights change, not on every session refresh
  const identity = user?.status === "active" ? `${user.id}:${user.role}` : null;

  useEffect(() => {
    if (!identity) return;
    const isDev = process.env.NODE_ENV === "development";
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL;

    // In production, only connect if a custom socket URL is explicitly provided.
    // This prevents "localhost:4000" connection errors on Vercel.
    if (!isDev && !socketUrl) {
      console.log("Realtime: No socket URL provided for production. Real-time features will use polling fallback.");
      return;
    }

    const socketInstance = new (ClientIO as any)(socketUrl || "http://localhost:4000", {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      // a fresh ticket for every (re)connection; the server decides which rooms it gets
      auth: (send: (data: object) => void) => {
        fetch("/api/socket-token", { cache: "no-store" })
          .then((res) => (res.ok ? res.json() : {}))
          .then(send)
          .catch(() => send({}));
      },
    });

    socketInstance.on("connect", () => setIsConnected(true));
    socketInstance.on("disconnect", () => setIsConnected(false));

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [identity]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
