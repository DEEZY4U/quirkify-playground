// Establish a connection with the Socket.IO server
const socket = io.connect('http://127.0.0.1:5000');

// Log when socket connects and request the list of connected clients
socket.on('connect', () => {
    console.log('Socket connected! Socket ID:', socket.id);
    socket.emit('request_clients_update');
});

// Listen for updates about connected clients
socket.on('clients_update', (clientList) => {
    console.log('Connected clients:', clientList);
    // Update the UI to display the list of connected clients (optional)
    // document.getElementById('clientList').textContent = clientList.join(', ');
});

// Get the canvas and its context
const canvas = document.getElementById('whiteboard');
const ctx = canvas.getContext('2d');

// Get toolbar elements
const colorPicker = document.getElementById('colorPicker');
const lineWidthControl = document.getElementById('lineWidth');
const clearButton = document.getElementById('clearButton');
const saveButton = document.getElementById('saveButton'); // Save button for persistence

// Function to resize the canvas to fit the container
function resizeCanvas() {
    // Get the actual display size of the canvas
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
}

// Resize the canvas initially and on window resize
resizeCanvas();
window.addEventListener('resize', () => {
    resizeCanvas();
    redrawCanvas(); // Redraw after resizing
});

// Variables for drawing
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let drawingData = []; // Stores drawing actions for saving and reloading

// Maintain a mapping of actions to users
let userActions = {}; // { userId: [action1, action2, ...] }

// Set the initial drawing styles
ctx.strokeStyle = colorPicker.value; // Default stroke color
ctx.lineWidth = lineWidthControl.value; // Default line width

// Update stroke color when the color picker value changes
colorPicker.addEventListener('input', (e) => {
    ctx.strokeStyle = e.target.value;
});

// Update line width when the slider value changes
lineWidthControl.addEventListener('input', (e) => {
    ctx.lineWidth = e.target.value;
});

// Start drawing
canvas.addEventListener('mousedown', (e) => {
    isDrawing = true;
    [lastX, lastY] = [e.offsetX, e.offsetY];
});

// Stop drawing
canvas.addEventListener('mouseup', () => isDrawing = false);
canvas.addEventListener('mouseout', () => isDrawing = false);

// Push drawing action with user tracking
function pushDrawingAction(action, userId) {
    if (!userUndoRedoStacks[userId]) {
        userUndoRedoStacks[userId] = { undoStack: [], redoStack: [] };
    }
    userUndoRedoStacks[userId].undoStack.push(action);
    userUndoRedoStacks[userId].redoStack = []; // Clear redo stack on new action
}

// Draw on the canvas
canvas.addEventListener('mousemove', (e) => {
    if (!isDrawing) return;

    const currentX = e.offsetX;
    const currentY = e.offsetY;

    // Draw locally
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(currentX, currentY);
    ctx.stroke();

    // Save the drawing action for persistence
    const action = {
        startX: lastX,
        startY: lastY,
        endX: currentX,
        endY: currentY,
        color: ctx.strokeStyle,
        lineWidth: ctx.lineWidth
    };
    // pushDrawingAction(action, socket.id);

    // Emit the drawing action to other connected clients
    socket.emit('draw_line', action);
    drawingData.push(action)

    [lastX, lastY] = [currentX, currentY];
});

// Listen for drawing actions from other clients
socket.on('draw_line', (data) => {
    // Draw the action on the canvas
    ctx.beginPath();
    ctx.moveTo(data.startX, data.startY);
    ctx.lineTo(data.endX, data.endY);
    ctx.strokeStyle = data.color;
    ctx.lineWidth = data.lineWidth;
    ctx.stroke();
});

// Listen for clear canvas event from other clients
socket.on('clear_canvas', (data) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawingData = [];
    // If boardId and data && data.persist, clear persisted data as well
    if (data && data.persist) {
        const boardId = getBoardIdFromPath();
        if (boardId) {
            fetch(`/boards/${boardId}/data`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ drawing_data: JSON.stringify([]) })
            });
        }
    }
});

// Get chat-related elements
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');

// Listen for new chat messages from the server
socket.on('chat_message', (data) => {
    const boardId = getBoardIdFromPath();
    if (data.boardId && data.boardId !== boardId) return;

    const messageElement = document.createElement('div');
    messageElement.classList.add('message-card');

    const cardHeader = document.createElement('div');
    cardHeader.classList.add('card-header');

    const senderName = document.createElement('span');
    senderName.classList.add('sender-name');
    senderName.textContent = data.username === getCurrentUsername() ? 'You' : data.username;

    const timestamp = document.createElement('span');
    timestamp.classList.add('timestamp');

    // Handle timestamp logic
    let date;
    try {
        date = new Date(data.timestamp); // Attempt to parse the timestamp
        if (isNaN(date.getTime())) {
            throw new Error('Invalid timestamp'); // Fallback if timestamp is invalid
        }
    } catch (error) {
        date = new Date(); // Use current time as fallback
    }

    // Format as HH:MM
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    timestamp.textContent = `${hours}:${minutes}`;

    const cardBody = document.createElement('div');
    cardBody.classList.add('card-body');

    const messageText = document.createElement('span');
    messageText.classList.add('message-text');
    messageText.textContent = data.message;

    cardHeader.appendChild(senderName);
    cardHeader.appendChild(timestamp);
    cardBody.appendChild(messageText);

    messageElement.appendChild(cardHeader);
    messageElement.appendChild(cardBody);

    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight; // Auto-scroll to the latest message
});

// Send chat message when the form is submitted
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const message = chatInput.value.trim();
    if (message) {
        const boardId = getBoardIdFromPath();
        socket.emit('chat_message', { message, boardId }); // Emit the chat message with boardId
        chatInput.value = '';
    }
});


// Clear the canvas when the "Clear" button is clicked
clearButton.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawingData = [];
    socket.emit('clear_canvas', { persist: true }); // Notify other clients to clear and persist
    // Also clear persisted data for this board
    const boardId = getBoardIdFromPath();
    if (boardId) {
        fetch(`/boards/${boardId}/data`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ drawing_data: JSON.stringify([]) })
        });
    }
});

// Utility function to robustly extract board ID from URL
function getBoardIdFromPath() {
    // Matches /boards/<id>/view
    const match = window.location.pathname.match(/\/boards\/(\d+)\/view/);
    return match ? match[1] : null;
}

// Save the drawing data to the server for persistence
saveButton.addEventListener('click', () => {
    const boardId = getBoardIdFromPath();
    if (!boardId) {
        console.error('Board ID not found in URL.');
        return;
    }

    if (drawingData.length === 0) {
        console.warn('No drawing data to save.');
        return;
    }

    fetch(`/boards/${boardId}/data`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ drawing_data: drawingData })
    })
        .then(response => response.json())
        .then(data => {
            if (data.message) {
                console.log('Save successful:', data.message);
                alert('Canvas saved successfully!');
            } else {
                console.error('Save failed:', data.error);
                alert('Failed to save canvas.');
            }
        })
        .catch(error => {
            console.error('Error saving drawing data:', error);
            alert('An error occurred while saving.');
        });
});


// Load the drawing data from the server when the page loads
function loadDrawingData() {
    const boardId = getBoardIdFromPath();
    if (!boardId) {
        console.error('Board ID not found in URL.');
        return;
    }

    fetch(`/boards/${boardId}/data`, {
        method: 'GET'
    })
        .then(response => response.json())
        .then(data => {
            drawingData = data.drawing_data || [];
            console.log('Loaded drawing data:', drawingData);
            redrawCanvas(); // Render the loaded drawing data
        })
        .catch(error => console.error('Error loading drawing data:', error));
}

// Redraw the canvas based on drawingData
function redrawCanvas() {
    // Clear the canvas before redrawing
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Iterate through the drawingData array and render each action
    drawingData.forEach(action => {
        // Validate the action structure
        if (
            action.startX !== undefined &&
            action.startY !== undefined &&
            action.endX !== undefined &&
            action.endY !== undefined &&
            action.color !== undefined &&
            action.lineWidth !== undefined
        ) {
            // Set the stroke style and line width
            ctx.strokeStyle = action.color;
            ctx.lineWidth = action.lineWidth;

            // Draw the line
            ctx.beginPath();
            ctx.moveTo(action.startX, action.startY);
            ctx.lineTo(action.endX, action.endY);
            ctx.stroke();
        } else {
            console.warn('Invalid action detected:', action);
        }
    });
}

// Eraser tool logic
const eraserButton = document.getElementById('eraserButton');
const eraserSizeControl = document.getElementById('eraserSize');
let isErasing = false;

eraserButton.addEventListener('click', () => {
    isErasing = !isErasing;
    eraserButton.textContent = isErasing ? 'Stop Erasing' : 'Eraser';
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDrawing && !isErasing) return;
    const currentX = e.offsetX;
    const currentY = e.offsetY;
    if (isErasing) {
        const eraserSize = parseInt(eraserSizeControl.value, 10) || 20;
        ctx.clearRect(currentX - eraserSize / 2, currentY - eraserSize / 2, eraserSize, eraserSize);
        socket.emit('erase_line', { x: currentX, y: currentY, size: eraserSize });
    } else {
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(currentX, currentY);
        ctx.stroke();
        const action = {
            startX: lastX,
            startY: lastY,
            endX: currentX,
            endY: currentY,
            color: ctx.strokeStyle,
            lineWidth: ctx.lineWidth
        };
        drawingData.push(action);
        socket.emit('draw_line', action);
    }
    [lastX, lastY] = [currentX, currentY];
});

socket.on('erase_line', (data) => {
    ctx.clearRect(data.x - data.size / 2, data.y - data.size / 2, data.size, data.size);
});

// User presence tracking
function getCurrentUsername() {
    // Try to get username from a meta tag or fallback
    const meta = document.querySelector('meta[name="current-username"]');
    return meta ? meta.getAttribute('content') : 'Anonymous';
}

function joinBoardPresence() {
    const boardId = getBoardIdFromPath();
    const username = getCurrentUsername();
    if (boardId && username) {
        socket.emit('join_board', { boardId, username });
    }
}

function leaveBoardPresence() {
    const boardId = getBoardIdFromPath();
    if (boardId) {
        socket.emit('leave_board', { boardId });
    }
}

window.addEventListener('DOMContentLoaded', joinBoardPresence);
window.addEventListener('beforeunload', leaveBoardPresence);

// Listen for both board_users_update and active_users events for maximum compatibility
function renderActiveUsers(userList) {
    const userListElem = document.getElementById('active-users-list');
    if (userListElem) {
        userListElem.innerHTML = '';
        const currentUsername = getCurrentUsername();
        const uniqueUsers = Array.from(new Set([...(userList || []), currentUsername]));
        uniqueUsers.forEach(username => {
            const li = document.createElement('li');
            li.textContent = username;
            if (username === currentUsername) {
                li.style.background = '#b3e6b3';
                li.style.fontWeight = 'bold';
                li.title = 'You';
            }
            userListElem.appendChild(li);
        });
    }
}

socket.on('board_users_update', renderActiveUsers);
socket.on('active_users', renderActiveUsers);

// Load the drawing data when the page loads
window.onload = loadDrawingData;
