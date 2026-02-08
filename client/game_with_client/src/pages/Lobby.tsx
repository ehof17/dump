import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Lobby() {
  const [roomId, setRoomId] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = roomId.trim();
    if (!trimmed) return;
    // navigate to /room/<roomId>
    navigate(`/room/${trimmed}`);
  };

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Lobby</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Room Number:
          <input
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            placeholder="e.g. 1234"
            style={{ marginLeft: "0.5rem" }}
          />
        </label>
        <button type="submit" style={{ marginLeft: "0.5rem" }}>
          Join Room
        </button>
      </form>
    </div>
  );
}

