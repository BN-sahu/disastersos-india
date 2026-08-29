'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

let socketInstance = null;

function getSocket(token) {
  if (socketInstance?.connected) return socketInstance;

  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 10,
  });

  return socketInstance;
}

export function useSocket() {
  const { token } = useAuth();
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const socketRef = useRef(null);
  const listenersRef = useRef(new Map());

  useEffect(() => {
    const socket = getSocket(token);
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    // Re-register any existing listeners
    listenersRef.current.forEach((handler, event) => {
      socket.on(event, handler);
    });

    return () => {
      // Don't disconnect — singleton shared across components
    };
  }, [token]);

  const on = useCallback((event, handler) => {
    const socket = socketRef.current;
    if (socket) {
      socket.on(event, (data) => {
        setLastEvent({ event, data, timestamp: new Date().toISOString() });
        handler(data);
      });
      listenersRef.current.set(event, handler);
    }
  }, []);

  const off = useCallback((event) => {
    const socket = socketRef.current;
    if (socket) {
      socket.off(event);
      listenersRef.current.delete(event);
    }
  }, []);

  const emit = useCallback((event, data) => {
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit(event, data);
    }
  }, []);

  const joinDisaster = useCallback((disasterId) => {
    emit('join-room:disaster', disasterId);
  }, [emit]);

  const leaveDisaster = useCallback((disasterId) => {
    emit('leave-room:disaster', disasterId);
  }, [emit]);

  return { connected, on, off, emit, joinDisaster, leaveDisaster, lastEvent };
}
