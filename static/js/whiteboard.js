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
    canvas.height = window.innerHeight * 0.8; // 80% of the window height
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

    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(e.offsetX, e.offsetY);
    ctx.stroke();
    [lastX, lastY] = [e.offsetX, e.offsetY];
});

// Clear the canvas when the "Clear" button is clicked
clearButton.addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});
