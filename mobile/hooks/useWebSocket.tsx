import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.backendUrl || 'http://localhost:5000';

interface MatchFoundData {
    opponent: string;
    stakeAmount: string;
    role: 'player1' | 'player2';
}

export function useWebSocket() {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [connected, setConnected] = useState(false);
    const [inQueue, setInQueue] = useState(false);
    const [queuePosition, setQueuePosition] = useState(0);
    const [matchFound, setMatchFound] = useState<MatchFoundData | null>(null);
    const socketRef = useRef<Socket | null>(null);

    // Initialize socket connection
    useEffect(() => {
        const newSocket = io(BACKEND_URL, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5
        });

        newSocket.on('connect', () => {
            console.log('WebSocket connected');
            setConnected(true);
        });

        newSocket.on('disconnect', () => {
            console.log('WebSocket disconnected');
            setConnected(false);
        });

        newSocket.on('queue:joined', (data: { position: number; waitingPlayers: number }) => {
            console.log('Joined queue:', data);
            setInQueue(true);
            setQueuePosition(data.position);
        });

        newSocket.on('queue:updated', (data: { position: number; waitingPlayers: number }) => {
            console.log('Queue updated:', data);
            setQueuePosition(data.position);
        });

        newSocket.on('match:found', (data: MatchFoundData) => {
            console.log('Match found:', data);
            setMatchFound(data);
            setInQueue(false);
        });

        newSocket.on('queue:left', () => {
            console.log('Left queue');
            setInQueue(false);
            setQueuePosition(0);
        });

        newSocket.on('queue:timeout', (data: { message: string }) => {
            console.log('Queue timeout:', data);
            setInQueue(false);
            setQueuePosition(0);
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        return () => {
            newSocket.close();
        };
    }, []);

    // Join matchmaking queue
    const joinQueue = useCallback((playerAddress: string, stakeAmount: string) => {
        if (!socket || !connected) {
            console.error('Socket not connected');
            return;
        }

        console.log('Joining queue:', { playerAddress, stakeAmount });
        socket.emit('queue:join', { playerAddress, stakeAmount });
    }, [socket, connected]);

    // Leave matchmaking queue
    const leaveQueue = useCallback((playerAddress: string) => {
        if (!socket || !connected) {
            console.error('Socket not connected');
            return;
        }

        console.log('Leaving queue:', playerAddress);
        socket.emit('queue:leave', { playerAddress });
    }, [socket, connected]);

    // Get queue status
    const getQueueStatus = useCallback((stakeAmount: string) => {
        if (!socket || !connected) {
            console.error('Socket not connected');
            return;
        }

        socket.emit('queue:status', { stakeAmount });
    }, [socket, connected]);

    // Clear match found state
    const clearMatchFound = useCallback(() => {
        setMatchFound(null);
    }, []);

    return {
        socket,
        connected,
        inQueue,
        queuePosition,
        matchFound,
        joinQueue,
        leaveQueue,
        getQueueStatus,
        clearMatchFound
    };
}
