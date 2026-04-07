const Chat = require('./Models/chat');

module.exports = (io) => {

    let users = {};

    io.on('connection', async (socket) => {
        console.log('Nuevo usuario conectado:', socket.id);

        // =========================
        // CARGAR MENSAJES ANTERIORES
        // =========================
        try {
            const oldMessages = await Chat.find({}).limit(8);
            oldMessages.forEach(msg => {
                socket.emit('chat message', {
                    nick: msg.nombreUsuario,
                    message: msg.mensaje,
                    type: 'user'
                });
            });
        } catch (err) {
            console.log('Error cargando mensajes:', err);
        }


        // =========================
        // REGISTRO DE USUARIO
        // =========================
        socket.on('new user', (nickname, cb) => {

            if (!nickname || nickname.trim() === '') {
                return cb({ success: false, message: 'Ingresa un usuario válido' });
            }

            if (users[nickname]) {
                return cb({ success: false, message: 'El usuario ya existe' });
            }

            socket.nickname = nickname;
            users[nickname] = socket;

            cb({ success: true });

            io.sockets.emit('update users', Object.keys(users));

            socket.broadcast.emit('chat message', {
                nick: 'Sistema',
                message: `✅ ${nickname} se ha unido al chat.`,
                type: 'system'
            });
        });


        // =========================
        // ENVÍO DE MENSAJES
        // =========================
        socket.on('send message', async (data, cb) => {

            if (!data || data.trim() === '') {
                return cb && cb('Error! Por favor ingresa tu mensaje');
            }

            let message = data.trim();

            // MENSAJE PRIVADO (whisper)
            if (message.startsWith('/w ')) {

                let msg = message.slice(3);
                const index = msg.indexOf(' ');

                if (index === -1) {
                    return cb && cb('Error! Usa /w usuario mensaje');
                }

                const name = msg.substring(0, index);
                const privateMsg = msg.substring(index + 1);

                if (!users[name]) {
                    return cb && cb('Error! Usuario no encontrado');
                }

                users[name].emit('whisper', {
                    msg: privateMsg,
                    nick: socket.nickname
                });

                socket.emit('whisper', {
                    msg: privateMsg,
                    nick: socket.nickname
                });

            } else {

                // MENSAJE NORMAL — guardar en MongoDB
                try {
                    const newMsg = new Chat({
                        nombreUsuario: socket.nickname,
                        mensaje: message
                    });
                    await newMsg.save();
                } catch (err) {
                    console.log('Error guardando mensaje:', err);
                }

                io.sockets.emit('chat message', {
                    nick: socket.nickname,
                    message: message,
                    type: 'user'
                });
            }
        });


        // =========================
        // DESCONEXIÓN
        // =========================
        socket.on('disconnect', () => {

            if (!socket.nickname) return;

            delete users[socket.nickname];

            io.sockets.emit('update users', Object.keys(users));

            io.sockets.emit('chat message', {
                nick: 'Sistema',
                message: `❌ ${socket.nickname} ha salido del chat.`,
                type: 'system'
            });
        });

    });
};