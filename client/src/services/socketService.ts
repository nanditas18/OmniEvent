import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();

  connect() {
    if (this.socket) return;

    // Connect to the backend server (on same origin proxy or localhost:3001)
    const socketUrl = window.location.hostname === 'localhost' ? 'http://localhost:3001' : '/';
    this.socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      this.isConnected = true;
      this.notifyListeners('connection:change', true);
    });

    this.socket.on('disconnect', () => {
      this.isConnected = false;
      this.notifyListeners('connection:change', false);
    });

    // Forward socket events to subscribers
    const events = [
      'attendee:updated',
      'kpi:updated',
      'team:created',
      'teams:batchCreated',
      'score:submitted',
      'leaderboard:updated',
      'announcement:created',
    ];

    events.forEach((event) => {
      this.socket?.on(event, (data) => {
        this.notifyListeners(event, data);
      });
    });
  }

  on(event: string, callback: (data: any) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback);

    // Return cleanup unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private notifyListeners(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((cb) => cb(data));
    }
  }

  getConnected(): boolean {
    return this.isConnected;
  }
}

export const socketService = new SocketService();
