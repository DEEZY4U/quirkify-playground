const socket = io.connect('http://127.0.0.1:5000');

// Log when socket connects
socket.on('connect', () => {
    console.log('Socket connected! Socket ID:', socket.id);
    // Request the current list of clients after connecting
    socket.emit('request_clients_update');
});

// Listen for the list of connected clients
socket.on('clients_update', (clientList) => {
    console.log('Connected clients:', clientList);
    // Optionally, display in the UI
    // document.getElementById('clientList').textContent = clientList.join(', ');
});

// Get the canvas and its context
const canvas = document.getElementById('whiteboard');
const ctx = canvas.getContext('2d');

// Get toolbar elements
const colorPicker = document.getElementById('colorPicker');
const lineWidthControl = document.getElementById('lineWidth');
const clearButton = document.getElementById('clearButton');

// Function to resize the canvas to fit the window
function resizeCanvas() {
    canvas.width = window.innerWidth * 0.9; // 90% of the window width
    canvas.height = window.innerHeight * 0.9; // 80% of the window height
}

// Resize the canvas initially
resizeCanvas();

// Re-adjust the canvas size when the window is resized
window.addEventListener('resize', resizeCanvas);

// Variables for drawing
let isDrawing = false;
let lastX = 0;
let lastY = 0;

// Set the initial drawing styles
ctx.strokeStyle = colorPicker.value; // Default color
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

    currentX = e.offsetX;
    currentY = e.offsetY;

    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(currentX, currentY);
    ctx.stroke();

    socket.emit('draw_line', {
        startX: lastX,
        startY: lastY,
        endX: currentX,
        endY: currentY,
        color: ctx.strokeStyle,
        lineWidth: ctx.lineWidth
    });

    [lastX, lastY] = [currentX, currentY];
});

socket.on('draw_line', (data) => {
    ctx.beginPath();
    ctx.moveTo(data.startX, data.startY);
    ctx.lineTo(data.endX, data.endY);
    ctx.strokeStyle = data.color;
    ctx.lineWidth = data.lineWidth;
    ctx.stroke();
});

// Clear the canvas when the "Clear" button is clicked
clearButton.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});
