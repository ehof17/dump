'use client';

import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

type SocketKey = "main" | "scattegory";

interface SocketContextType {
  sockets: Record<SocketKey, Socket | null>;
  userId: string | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {

  const [sockets, setSockets] = useState<Record<SocketKey, Socket | null>>({
    main: null,
    scattegory: null,
  });

  const [userId] = useState(() => {
    if (typeof window === "undefined") return null;

    let id = localStorage.getItem("userId");

    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("userId", id);
    }

    return id;
  });

  useEffect(() => {
    if (!userId) return;

    const mainSocket = io("https://game.elijah-hoffman.org", {
      auth: { userId },
    });

    const scattegorySocket = io("https://game.elijah-hoffman.org/scattegory", {
      auth: { userId },
    });

    setSockets({
      main: mainSocket,
      scattegory: scattegorySocket,
    });

    return () => {
      mainSocket.disconnect();
      scattegorySocket.disconnect();
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={{ sockets, userId }}>
      {children}
    </SocketContext.Provider>
  );
};


export const useSocket = (key: "main" | "scattegory") => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("Must use inside provider");
  return ctx.sockets[key];
};

export const useUserId = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("Must use inside provider");
  return ctx.userId;
};