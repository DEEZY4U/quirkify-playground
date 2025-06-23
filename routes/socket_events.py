from flask_socketio import SocketIO, emit
from run import socketio

@socketio.on('draw_line')
def handle_draw_line(data):
    """
    This event is triggered when a client sends a new drawing line.
    It broadcasts the line data to all connected clients.
    """
    emit('draw_line', data, broadcast=True, include_self=True)