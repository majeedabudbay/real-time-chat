const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const User = require('../models/User');

const setupSocketHandlers = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
      socket.userId = decoded.userId;
      socket.username = decoded.username;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    console.log(`User connected: ${socket.username} (${socket.userId})`);

    socket.join('public_chat');
    
    socket.emit('connected', {
      message: `Welcome to the chat, ${socket.username}!`,
      userId: socket.userId,
      username: socket.username
    });

    socket.on('send_message', async (data) => {
      try {
        const { content } = data;
        
        if (!content || content.trim().length === 0) {
          return;
        }

        const message = new Message({
          senderId: socket.userId,
          senderUsername: socket.username,
          content: content.trim()
        });

        await message.save();

        io.to('public_chat').emit('new_message', {
          id: message._id,
          senderId: message.senderId,
          senderUsername: message.senderUsername,
          content: message.content,
          timestamp: message.timestamp,
          editedAt: message.editedAt,
          deletedAt: message.deletedAt
        });

      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('edit_message', async ({ messageId, content }) => {
      try {
        if (!messageId || !content || !content.trim()) return;
        const message = await Message.findById(messageId);
        if (!message) return;
        if (String(message.senderId) !== String(socket.userId)) return; // only author can edit

        message.content = content.trim();
        message.editedAt = new Date();
        await message.save();

        io.to('public_chat').emit('message_updated', {
          id: message._id,
          content: message.content,
          editedAt: message.editedAt
        });
      } catch (error) {
        console.error('Edit message error:', error);
        socket.emit('error', { message: 'Failed to edit message' });
      }
    });

    socket.on('delete_message', async ({ messageId }) => {
      try {
        if (!messageId) return;
        const message = await Message.findById(messageId);
        if (!message) return;
        if (String(message.senderId) !== String(socket.userId)) return; // only author can delete

        message.deletedAt = new Date();
        await message.save();

        io.to('public_chat').emit('message_deleted', { id: message._id, deletedAt: message.deletedAt });
      } catch (error) {
        console.error('Delete message error:', error);
        socket.emit('error', { message: 'Failed to delete message' });
      }
    });

    socket.on('typing_start', () => {
      socket.to('public_chat').emit('user_typing', {
        username: socket.username,
        userId: socket.userId
      });
    });

    socket.on('typing_stop', () => {
      socket.to('public_chat').emit('user_stopped_typing', {
        username: socket.username,
        userId: socket.userId
      });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.username} (${socket.userId})`);
      socket.to('public_chat').emit('user_left', {
        username: socket.username,
        userId: socket.userId
      });
    });
  });
};

module.exports = { setupSocketHandlers };