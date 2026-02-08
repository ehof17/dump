import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { socket } from "../socket";

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    // connect if not connected
    if (!socket.connected) {
      socket.connect();
    }

    // join this room
    socket.emit("join_room", roomId);

    // listener for messages in this room
    const handleReceiveMessage = (payload) => {
      setMessages((prev) => [...prev, payload]);
    };

    const handleUserJoined = (payload) => {
      setMessages((prev) => [
        ...prev,
        { system: true, message: `${payload.userId} joined the room` },
      ]);
    };

    socket.on("receive_message", handleReceiveMessage);
    socket.on("user_joined", handleUserJoined);

    // cleanup when leaving this component
    return () => {
      socket.off("receive_message", handleReceiveMessage);
      socket.off("user_joined", handleUserJoined);
      // optional: tell server you left (if you add such handler)
      // socket.emit("leave_room", roomId);
      // optional: socket.disconnect();  // only if you want to fully disconnect
    };
  }, [roomId]);

  const sendMessage = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    socket.emit("send_message", { roomId, message: trimmed });
    setInput("");
  };

  const goBack = () => {
    navigate("/");
  };

  return (
    <div style={{ padding: "2rem" }}>
      <button onClick={goBack}>← Back to Lobby</button>
      <h1>Room {roomId}</h1>

      <div
        style={{
          border: "1px solid #ccc",
          borderRadius: "4px",
          padding: "1rem",
          marginTop: "1rem",
          maxWidth: "400px",
          height: "300px",
          overflowY: "auto",
        }}
      >
        {messages.map((m, idx) =>
          m.system ? (
            <div key={idx} style={{ fontStyle: "italic", color: "#666" }}>
              {m.message}
            </div>
          ) : (
            <div key={idx}>
              <strong>{m.userId.slice(0, 4)}:</strong> {m.message}
            </div>
          )
        )}
      </div>

      <form onSubmit={sendMessage} style={{ marginTop: "1rem" }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message"
          style={{ width: "250px" }}
        />
        <button type="submit" style={{ marginLeft: "0.5rem" }}>
          Send
        </button>
      </form>
    </div>
  );
}

