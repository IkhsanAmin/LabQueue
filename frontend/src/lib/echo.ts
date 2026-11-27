"use client";

import { useEffect, useState } from "react";
import Echo from "laravel-echo";
import Pusher from "pusher-js";

declare global {
  interface Window {
    Pusher?: typeof Pusher;
  }
}

export function useLabRealtime(onLabUpdated: () => void) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    window.Pusher = Pusher;

    const wsHost = process.env.NEXT_PUBLIC_WS_HOST || window.location.hostname || "127.0.0.1";
    const wsPort = Number(process.env.NEXT_PUBLIC_WS_PORT || "8081");
    const wsKey = process.env.NEXT_PUBLIC_WS_KEY || "labqueue-local-key";

    const echo = new Echo({
      broadcaster: "reverb",
      key: wsKey,
      wsHost,
      wsPort,
      wssPort: wsPort,
      forceTLS: false,
      enabledTransports: ["ws", "wss"],
    });

    const pusherConn = (echo.connector as unknown as { pusher?: Pusher })?.pusher?.connection;
    const handleConnected = () => setConnected(true);
    const handleDisconnected = () => setConnected(false);

    if (pusherConn) {
      if (pusherConn.state === "connected") {
        queueMicrotask(() => setConnected(true));
      }
      pusherConn.bind("connected", handleConnected);
      pusherConn.bind("disconnected", handleDisconnected);
      pusherConn.bind("unavailable", handleDisconnected);
    }

    const channel = echo.channel("lab-session");
    channel.listen(".lab.updated", () => {
      onLabUpdated();
    });

    return () => {
      if (pusherConn) {
        pusherConn.unbind("connected", handleConnected);
        pusherConn.unbind("disconnected", handleDisconnected);
        pusherConn.unbind("unavailable", handleDisconnected);
      }
      echo.leaveChannel("lab-session");
      echo.disconnect();
    };
  }, [onLabUpdated]);

  return connected;
}
