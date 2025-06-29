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
    drawingData.push(action);

    // Emit the drawing action to other connected clients
    socket.emit('draw_line', action);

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
    // Only display messages for the current board
    const boardId = getBoardIdFromPath();
    if (data.boardId && data.boardId !== boardId) return;
    const messageElement = document.createElement('div');
    messageElement.textContent = `[${data.timestamp}] ${data.username}: ${data.message}`;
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
    console.log('Current pathname:', window.location.pathname);
    console.log('Extracted boardId:', boardId);
    if (!boardId) {
        console.error('Board ID not found in URL.');
        return;
    }
    fetch(`/boards/${boardId}/data`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ drawing_data: JSON.stringify(drawingData) })
    })
        .then(response => response.json())
        .then(data => console.log('Save successful:', data))
        .catch(error => console.error('Error saving drawing data:', error));
});

// Load the drawing data from the server when the page loads
function loadDrawingData() {
    const boardId = getBoardIdFromPath();
    console.log('Current pathname:', window.location.pathname);
    console.log('Extracted boardId:', boardId);
    if (!boardId) {
        console.error('Board ID not found in URL.');
        return;
    }
    fetch(`/boards/${boardId}/data`, {
        method: 'GET'
    })
        .then(response => response.json())
        .then(data => {
            drawingData = JSON.parse(data.drawing_data || '[]'); // Parse the saved drawing data
            redrawCanvas(); // Render the loaded drawing data
        })
        .catch(error => console.error('Error loading drawing data:', error));
}

// Redraw the canvas based on the saved drawing data
function redrawCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Clear the canvas
    drawingData.forEach(action => {
        ctx.beginPath();
        ctx.moveTo(action.startX, action.startY);
        ctx.lineTo(action.endX, action.endY);
        ctx.strokeStyle = action.color;
        ctx.lineWidth = action.lineWidth;
        ctx.stroke();
    });
}

// Load the drawing data when the page loads
window.onload = loadDrawingData;
