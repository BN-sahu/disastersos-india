import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { logger } from '../utils/index.js';
import { setUserOnline, setUserOffline, getOnlineUsers } from '../services/redis.service.js';

/**
 * Socket.IO initialization with JWT authentication, presence tracking,
 * disaster-scoped rooms, and real-time event handlers.
 */
export function initializeSocketHandlers(io) {
  // JWT authentication middleware for Socket.IO
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (token) {
      try {
        socket.user = jwt.verify(token, config.jwtSecret);
      } catch {
        // Allow unauthenticated connections for public updates
        socket.user = { role: 'guest' };
      }
    } else {
      socket.user = { role: 'guest' };
    }
    next();
  });

  io.on('connection', async (socket) => {
    logger.info(`Socket connected: ${socket.id} (role: ${socket.user?.role || 'guest'})`);

    // ── Presence tracking ─────────────────────────────────
    if (socket.user?.id) {
      await setUserOnline(socket.user.id, socket.user.role, socket.id);
      // Broadcast presence to admins
      const onlineUsers = await getOnlineUsers();
      io.to('role:admin').to('role:coordinator').emit('presence:update', {
        online: onlineUsers.length,
        users: onlineUsers,
        timestamp: new Date().toISOString(),
      });
    }

    // ── Room management ───────────────────────────────────
    socket.on('join-room:disaster', (disasterId) => {
      socket.join(`disaster:${disasterId}`);
      logger.debug(`Socket ${socket.id} joined room disaster:${disasterId}`);
    });

    socket.on('leave-room:disaster', (disasterId) => {
      socket.leave(`disaster:${disasterId}`);
      logger.debug(`Socket ${socket.id} left room disaster:${disasterId}`);
    });

    // Join global updates room by default
    socket.join('global');

    // Role-based rooms
    if (socket.user?.role) {
      socket.join(`role:${socket.user.role}`);
    }

    // ── Client → Server events ────────────────────────────

    // Team sends GPS location
    socket.on('team:location', (data) => {
      const { teamId, latitude, longitude } = data;
      if (!teamId || latitude == null || longitude == null) return;

      // Broadcast to all clients in the same disaster room
      io.to('global').emit('team:location-update', {
        teamId,
        latitude,
        longitude,
        timestamp: new Date().toISOString(),
      });
    });

    // Client submits incident via socket (alternative to REST)
    socket.on('incident:report', (data) => {
      // This is handled by REST primarily; socket is for real-time submission
      io.to('global').emit('incident:created', {
        ...data,
        timestamp: new Date().toISOString(),
        source: 'socket',
      });
    });

    // Client submits emergency request via socket
    socket.on('request:submit', (data) => {
      io.to('global').emit('request:created', {
        ...data,
        timestamp: new Date().toISOString(),
        source: 'socket',
      });
    });

    // ── Typing indicator for AI chat ─────────────────────
    socket.on('ai:typing', (data) => {
      socket.broadcast.emit('ai:typing', {
        userId: socket.user?.id,
        isTyping: data.isTyping,
      });
    });

    // ── Request online users list ─────────────────────────
    socket.on('presence:request', async () => {
      const onlineUsers = await getOnlineUsers();
      socket.emit('presence:update', {
        online: onlineUsers.length,
        users: onlineUsers,
        timestamp: new Date().toISOString(),
      });
    });

    // ── Ping/Pong for connection health ───────────────────
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
    });

    socket.on('disconnect', async (reason) => {
      logger.debug(`Socket disconnected: ${socket.id} (${reason})`);

      // Remove from presence
      if (socket.user?.id) {
        await setUserOffline(socket.user.id);
        const onlineUsers = await getOnlineUsers();
        io.to('role:admin').to('role:coordinator').emit('presence:update', {
          online: onlineUsers.length,
          users: onlineUsers,
          timestamp: new Date().toISOString(),
        });
      }
    });
  });

  // ── Periodic statistics broadcast ─────────────────────────
  // Broadcast a heartbeat every 30 seconds to keep clients aware
  setInterval(() => {
    io.to('global').emit('server:heartbeat', {
      timestamp: new Date().toISOString(),
      connectedClients: io.engine?.clientsCount || 0,
    });
  }, 30000);

  logger.info('Socket.IO handlers initialized (with presence & disaster-scoped rooms)');
  return io;
}

// ─────────────────────────────────────────────────────────────
// Broadcast helpers — called from route handlers
// ─────────────────────────────────────────────────────────────

export function broadcastIncidentCreated(io, incident) {
  io.to('global').emit('incident:created', {
    incident,
    timestamp: new Date().toISOString(),
  });
  if (incident.disaster_id) {
    io.to(`disaster:${incident.disaster_id}`).emit('incident:created', {
      incident,
      timestamp: new Date().toISOString(),
    });
  }
}

export function broadcastIncidentUpdated(io, incident) {
  io.to('global').emit('incident:updated', {
    incident,
    timestamp: new Date().toISOString(),
  });
  if (incident.severity === 'extreme' || incident.severity === 'critical') {
    io.to('global').emit('incident:critical', {
      incident,
      timestamp: new Date().toISOString(),
    });
  }
}

export function broadcastRequestCreated(io, request) {
  io.to('global').emit('request:created', {
    request,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastRequestAssigned(io, request) {
  io.to('global').emit('request:assigned', {
    request,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastRequestCompleted(io, request) {
  io.to('global').emit('request:completed', {
    request,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastTeamStatusChange(io, team) {
  io.to('global').emit('team:status-change', {
    team,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastResourceAllocated(io, allocation) {
  io.to('global').emit('resource:allocated', {
    allocation,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastResourceShortage(io, resource) {
  io.to('global').emit('resource:shortage', {
    resource,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastShelterCapacityWarning(io, shelter) {
  io.to('global').emit('shelter:capacity-warning', {
    shelter,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastNewAlert(io, alert) {
  io.to('global').emit('alert:new', {
    alert,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastDisasterStatusUpdate(io, disaster) {
  io.to('global').emit('disaster:status-update', {
    disaster,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastStatisticsUpdate(io, statistics) {
  io.to('global').emit('statistics:update', {
    statistics,
    timestamp: new Date().toISOString(),
  });
}

export function broadcastAISummaryUpdate(io, summary) {
  io.to('global').emit('ai:summary-update', {
    summary,
    timestamp: new Date().toISOString(),
  });
}
