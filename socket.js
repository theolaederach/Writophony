// Function: Serveur IO séparé de l'application
// Author: NPone29
// Date: 11/12/2026
// Version: 1.0

const { Server } = require('socket.io');

let io = null;

module.exports = {
    
    init(httpServer) {
        io = new Server(httpServer, { cors: { origin: '*' } });
        return io;
    },
    getIO() {
        if (!io) throw new Error('Socket.io pas encore initialisé');
        return io;
    }
};