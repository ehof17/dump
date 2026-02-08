const express = require("express")
const app = express();
const http = require("http");
const { Server } = require("socket.io")
const cors = require("cors");

app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      "http://game.elijah-hoffman.org", //frontend url
      "http://192.168.0.138:3000", // dev server
    ],
    methods: ["GET", "POST"],
},
});
// roomId -> Map(socketId -> username)
const rooms = new Map();
// set of numbers available to all rooms
// dummy implementation of what would be players
const availableNumsMap = new Map();
// map (room id,player id) -> submitted_nums
const roomPlayerNums = new Map(); 
// roomId -> Map(playerId -> Set(numbers))

//interface numsRequest = {
//  num:number,
//  userId:string,
//  roomId:string,
//}
//
//
//
//
function getPlayerNumsSet(roomId, playerId) {
  // Get or create the inner map for the room
  let playerMap = roomPlayerNums.get(roomId);
  if (!playerMap) {
    playerMap = new Map();
    roomPlayerNums.set(roomId, playerMap);
  }

  // Get or create the set of numbers for this player
  let nums = playerMap.get(playerId);
  if (!nums) {
    nums = new Set();
    playerMap.set(playerId, nums);
  }

  return nums;
}

function addSubmittedNumber(roomId, playerId, num) {
  const nums = getPlayerNumsSet(roomId, playerId);
  nums.add(num);
}

function removeAvailableNum(roomId, num) {
  const nums = availableNumsMap.get(roomId);

  if (!nums) return false;  // room not initialized
  if (!nums.has(num)) return false; // num not available

  nums.delete(num);
  return true;
}

io.on("connection", (socket)=>{
  const userId = socket.handshake.auth.userId;

  socket.on("join_room", ({ room_id, user_id, userName }) => {
    socket.join(room_id);

    let room = rooms.get(room_id);
    if (!room) {
      room = new Map();
      rooms.set(room_id, room);
      const nums = new Set([...Array(10).keys()].map(n => n + 1));
      availableNumsMap.set(room_id, nums);
    }
    if (userId != user_id){
      console.log("Some shenanigans happening. user ids dont match")
    }
    // need to check if username already exist
    room.set(userId, userName || `User-${userId}`);

    // Build a user list like [{id, name}, ...]
    const users = [...room.entries()].map(([id, name]) => ({ id, name }));

    // Send to EVERYONE in the room (including the new user)
    io.to(room_id).emit("room_users", users);
  });

  socket.on("leave_room", ({ room_id, user_id }) => {
   console.log(`Room {room_id} was requested to leave by {user_id}`) 

    const room = rooms.get(room_id);
    if (!room) return;

    room.delete(user_id);

    const users = [...room.entries()].map(([id, u]) => ({
      id,
      name: u.name,
    }));
    // send update
    io.to(room_id).emit("room_users", users);

    if (room.size === 0) rooms.delete(room_id);
  });

  
// how will this play with the reloading
// does it make sense to delete the room and all that
// Or should this fire off a timer or something
  // So if everyone leaves and comes back we wont have to re set everything up
  socket.on("disconnect", () => {
    console.log("Disconnected user...")
    // remove this socket from any room it's in
    for (const [roomId, room] of rooms.entries()) {
      for (const [userId, info] of room.entries()) {
        if (info.socketId === socket.id) {
          room.delete(userId);
          const users = [...room.entries()].map(([id, u]) => ({
            id,
            name: u.name,
          }));
          io.to(roomId).emit("room_users", users);
        }
      }
      if (room.size === 0) rooms.delete(roomId);
    }
  });

  socket.on("send_message", ({room_id, message}) => {
    console.log("server received room id and message")
    console.log(room_id)
    console.log(message)
   
    io.to(room_id).emit("receive_message",
    {
      userId: socket.id,
      message,
    });

  })

//
  // {unique: "", score: ""}
  socket.on("submit_num",({num, userId, roomId}) =>{
    // is num available?
    // If the uniqueIdentifier was already submitted
    const availableNums = availableNumsMap.get(roomId);
    if (!availableNums.has(num)) return;
    // add to submitted numbers of user
    addSubmittedNumber(roomId, userId, num);
    // remove from availability
    removeAvailableNum(roomId, num);
    // send out message that availability has been updated
    // 
    io.to(roomId).emit("remove_availability", {"userId": userId, "value":num});
  })

  socket.on("request_prev_subs", ({room_id}) => {
    const submissions = roomPlayerNums.get(room_id);
    // format submissions from key -> set(num_x)
    // to {"userId": key, value: {num_x}}
    //
    if (!submissions) return;

    const formatted = [];

    for (const [userId, numSet] of submissions.entries()) {
      for (const value of numSet) {
        formatted.push({ userId, value });
      }
    }
    io.to(room_id).emit("receive_subs", formatted);

  })
})

server.listen(3001, () => {
  console.log("SERVER IS RUNNING");
})


