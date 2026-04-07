const express = require('express');
const path = require('path');
const { createServer } = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

// =========================
// CONEXIÓN A MONGODB
// =========================
const dbURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1/chat-database';
mongoose.connect(dbURI)
    .then(() => console.log('Base de datos conectada'))
    .catch(err => console.log('Error en DB:', err));

// =========================
// ARCHIVOS ESTÁTICOS
// =========================
app.use(express.static(path.join(__dirname, '../public')));

// =========================
// SOCKETS
// =========================
require('./sockets')(io);

// =========================
// SERVIDOR
// =========================
const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});