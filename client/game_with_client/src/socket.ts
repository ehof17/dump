import { io } from "socket.io-client";
export const socket = io("https://game.elijah-hoffman.org", {
  path: "/socket.io",
});
