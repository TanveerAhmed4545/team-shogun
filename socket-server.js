require('dotenv').config({ path: '.env.local' });
const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const { isProjectMember, readSocketTicket, emitKey, sameText } = require('./lib/access.cjs');

if (!emitKey() || !process.env.MONGODB_URI) {
  console.error('Socket server needs NEXTAUTH_SECRET (or SOCKET_SECRET) and MONGODB_URI.');
  process.exit(1);
}
mongoose.connect(process.env.MONGODB_URI).catch((error) => console.error('MongoDB connection failed:', error.message));

const findById = (collection, id) =>
  mongoose.isValidObjectId(id)
    ? mongoose.connection.collection(collection).findOne({ _id: new mongoose.Types.ObjectId(String(id)) })
    : null;

// Only the website may open a browser connection
const allowedOrigins = [process.env.NEXTAUTH_URL, ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000'])]
  .filter(Boolean)
  .map((url) => new URL(url).origin);

const app = express();
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: allowedOrigins, methods: ['GET', 'POST'] },
});

// Every connection must prove who it is; role and status come from the database
io.use(async (socket, next) => {
  try {
    const ticket = readSocketTicket(socket.handshake.auth?.token);
    const user = ticket && (await findById('users', ticket.id));
    if (!user || user.status !== 'active') return next(new Error('Unauthorized'));
    socket.data.user = { id: ticket.id, name: user.name, role: user.role };
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  const { user } = socket.data;

  // The server chooses the rooms; the browser cannot ask for someone else's
  socket.join([`user-${user.id}`, 'projects-channel', 'team-channel']);
  if (user.role === 'admin') socket.join('admin-channel');

  socket.on('join_chat', async (projectId) => {
    try {
      if (isProjectMember(await findById('projects', projectId), user)) socket.join(`chat-${projectId}`);
    } catch (error) {
      console.error('join_chat failed:', error.message);
    }
  });
  socket.on('leave_chat', (projectId) => socket.leave(`chat-${projectId}`));

  const typing = (event) => (payload) => {
    const room = `chat-${payload?.projectId}`;
    if (socket.rooms.has(room)) socket.to(room).emit(event, { userName: user.name });
  };
  socket.on('typing', typing('user_typing'));
  socket.on('stop_typing', typing('user_stop_typing'));
});

// Used by the Next.js server to push events
app.post('/emit', (req, res) => {
  if (!sameText(req.headers.authorization || '', `Bearer ${emitKey()}`)) {
    return res.status(401).json({ error: 'Unauthorized emit attempt' });
  }

  const { channel, event, data } = req.body || {};
  if (!channel || !event) {
    return res.status(400).json({ error: 'Channel and event are required' });
  }

  // Role or status changed: drop the user's connections so rooms are decided again
  if (event === 'force-disconnect') io.in(channel).disconnectSockets(true);
  else io.to(channel).emit(event, data);
  res.status(200).json({ success: true });
});

const PORT = process.env.SOCKET_PORT || 4000;
httpServer.listen(PORT, () => console.log(`🚀 Socket.io Server running on port ${PORT}`));
