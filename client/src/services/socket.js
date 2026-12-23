import { io } from "socket.io-client";
import { API_ORIGIN } from "./api";

let socket = null;

export const connectSocket = (token) => {
  if (!token) return null;
  if (socket && socket.connected) return socket;

  socket = io(API_ORIGIN, {
    auth: { token },
    transports: ["websocket", "polling"],
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
