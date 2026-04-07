const socket = io();

// =========================
// SELECTORES
// =========================
const nicknameContainer = $('#nickname-container');
const chatContainer = $('#chat-container');
const nicknameForm = $('#nickname-form');
const nicknameInput = $('#nickname-input');
const nicknameError = $('#nickname-error');

const messageForm = $('#message-form');
const messageInput = $('#message-input');
const messagesDiv = $('#messages');

const userList = $('#user-list');
const userCount = $('#user-count');

let myNickname = '';


// =========================
// REGISTRO DE USUARIO
// =========================
nicknameForm.submit((e) => {
    e.preventDefault();

    const nickname = nicknameInput.val().trim();

    // VALIDACIÓN
    if (nickname === "") {
        nicknameError.html(`
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i>
                ¡Error! El nombre de usuario no puede estar vacío.
            </div>
        `);
        return;
    }

    // ENVÍO AL SERVIDOR
    socket.emit('new user', nickname, (response) => {

        if (response.success) {

            myNickname = nickname;

            nicknameContainer.addClass('d-none');
            chatContainer.removeClass('d-none');

            nicknameError.html('');
        } else {
            nicknameError.html(`
                <div class="alert alert-danger">
                    ${response.message}
                </div>
            `);
        }

        nicknameInput.val('');
    });
});


// =========================
// ENVÍO DE MENSAJES
// =========================
messageForm.submit((e) => {
    e.preventDefault();

    const message = messageInput.val().trim();

    if (message) {

        socket.emit('send message', message, (error) => {
            if (error) {
                messagesDiv.append(`
                    <div class="text-danger">${error}</div>
                `);
            }
        });

        messageInput.val('');
    }
});


// =========================
// MENSAJES NORMALES
// =========================
socket.on('chat message', (data) => {

    const messageClass = data.type === 'system' ? 'message-system' : 'message-user';
    const nickSpan = data.type === 'system'
        ? ''
        : `<strong>${data.nick}:</strong> `;

    const messageElement = $(`
        <div class="mb-2 ${messageClass}">
            ${nickSpan}${data.message}
        </div>
    `);

    messagesDiv.append(messageElement);

    if (messagesDiv[0]) {
        messagesDiv.scrollTop(messagesDiv[0].scrollHeight);
    }
});


// =========================
// MENSAJES PRIVADOS (WHISPER)
// =========================
socket.on('whisper', (data) => {

    const messageElement = $(`
        <div class="mb-2 text-primary">
            <strong>(Privado) ${data.nick}:</strong> ${data.msg}
        </div>
    `);

    messagesDiv.append(messageElement);

    if (messagesDiv[0]) {
        messagesDiv.scrollTop(messagesDiv[0].scrollHeight);
    }
});


// =========================
// LISTA DE USUARIOS
// =========================
socket.on('update users', (users) => {

    userList.empty();

    users.forEach(user => {
        const userItem = $(`
            <li class="user-list-item">
                <i class="fas fa-user"></i> ${user}
            </li>
        `);
        userList.append(userItem);
    });

    userCount.text(`${users.length} usuario${users.length !== 1 ? 's' : ''}`);
});


// =========================
// DESCONECTADO
// =========================
socket.on('disconnect', () => {

    messagesDiv.append(`
        <div class="mb-2 message-system text-danger">
            ⚠️ Desconectado del servidor. Recargando...
        </div>
    `);

    setTimeout(() => {
        location.reload();
    }, 3000);
});