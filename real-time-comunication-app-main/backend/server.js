const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*', // For development, allow all
    methods: ['GET', 'POST'],
  },
});

// Simple memory store for demonstration
const rooms = {};

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('join-room', (roomId, userId) => {
    socket.join(roomId);
    if (!rooms[roomId]) {
      rooms[roomId] = [];
    }
    rooms[roomId].push({ socketId: socket.id, userId });

    console.log(`Socket ${socket.id} joined room: ${roomId}`);
    
    // Notify others in room
    socket.to(roomId).emit('user-connected', { userId, socketId: socket.id });

    // WebRTC Signaling
    socket.on('offer', (payload) => {
        io.to(payload.target).emit('offer', {
            callerId: socket.id,
            sdp: payload.sdp,
        });
    });

    socket.on('answer', (payload) => {
        io.to(payload.target).emit('answer', {
            answererId: socket.id,
            sdp: payload.sdp,
        });
    });

    socket.on('ice-candidate', (payload) => {
        io.to(payload.target).emit('ice-candidate', {
            senderId: socket.id,
            candidate: payload.candidate,
        });
    });

    // Whiteboard Sync
    socket.on('draw-action', (data) => {
        socket.to(roomId).emit('draw-action', data);
    });

    // Chat Message
    socket.on('chat-message', (data) => {
        socket.to(roomId).emit('chat-message', data);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      rooms[roomId] = rooms[roomId].filter((u) => u.socketId !== socket.id);
      socket.to(roomId).emit('user-disconnected', socket.id);
    });
  });
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'Platform is healthy', time: new Date() });
});

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Backend Signaling Server running on http://localhost:${PORT}`);
});
