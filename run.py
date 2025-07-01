import sys
sys.dont_write_bytecode = True

from flask import Flask
from models import db, bcrypt
from flask_login import LoginManager
from flask_migrate import Migrate
from flask_socketio import SocketIO, emit, join_room, leave_room

app = Flask(__name__)

app.config['SECRET_KEY'] = 'sauravam'
app.config["SQLALCHEMY_DATABASE_URI"] = 'sqlite:///app.db'
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db.init_app(app)
bcrypt.init_app(app)
migrate = Migrate(app, db)
socketio = SocketIO(app, cors_allowed_origins="*")
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'auth.login'

@login_manager.user_loader
def load_user(user_id):
    from models.user_model import User
    return User.query.get(int(user_id))

from routes import main
from routes.auth import auth
from routes.whiteboard import whiteboard
from routes.board_api import init_api
from routes.browser_views import browser_views
app.register_blueprint(main)
app.register_blueprint(auth)
app.register_blueprint(whiteboard)
app.register_blueprint(browser_views)
init_api(app)

from flask import request
connected_clients = set()

@socketio.on('connect')
def handle_connect():
    connected_clients.add(request.sid)
    print(f"Client connected: {request.sid}")
    print(f"All connected clients: {connected_clients}")
    sys.stdout.flush()
    emit('clients_update', list(connected_clients), broadcast=True)

@socketio.on('disconnect')
def handle_disconnect():
    sid = request.sid
    # Remove user from all boards they were in
    for board_id in list(board_active_users.keys()):
        if sid in board_active_users[board_id]:
            del board_active_users[board_id][sid]
            # Use 'active_users' event for consistency
            emit('active_users', list(board_active_users[board_id].values()), room=board_id)
    connected_clients.discard(sid)
    print(f"Client disconnected: {sid}")
    print(f"All connected clients: {connected_clients}")
    sys.stdout.flush()
    emit('clients_update', list(connected_clients), broadcast=True)

@socketio.on('request_clients_update')
def handle_request_clients_update():
    print(f"Client {request.sid} requested clients update.")
    sys.stdout.flush()
    emit('clients_update', list(connected_clients))

@socketio.on('draw_line')
def handle_draw_line(data):
    emit('draw_line', data, broadcast=True, include_self=True)

from flask_login import current_user
from datetime import datetime
from models.board_model import Board

# Track which users are present on which board
board_active_users = {}  # {board_id: {sid: username}}

@socketio.on('join_board')
def handle_join_board(data):
    board_id = str(data.get('board_id') or data.get('boardId'))  # Accept both keys
    username = data.get('username', 'Anonymous')
    if not board_id:
        return
    sid = request.sid
    if board_id not in board_active_users:
        board_active_users[board_id] = {}
    board_active_users[board_id][sid] = username
    join_room(board_id, sid=sid)
    # Always emit the current list to the joining user and the room
    emit('active_users', list(board_active_users[board_id].values()), room=board_id)
    emit('active_users', list(board_active_users[board_id].values()), to=sid)

@socketio.on('leave_board')
def handle_leave_board(data):
    board_id = str(data.get('board_id') or data.get('boardId'))
    sid = request.sid
    if board_id in board_active_users and sid in board_active_users[board_id]:
        del board_active_users[board_id][sid]
        emit('active_users', list(board_active_users[board_id].values()), room=board_id)
    leave_room(board_id, sid=sid)

@socketio.on('chat_message')
def handle_chat_message(data):
    board_id = data.get('boardId')
    if not board_id:
        return
    board = Board.query.get(int(board_id))
    if not board or current_user not in board.shared_with:
        return  # Only allow chat if user has access
    emit('chat_message', {
        'username': current_user.username if current_user.is_authenticated else 'Anonymous',
        'message': data['message'],
        'timestamp': datetime.now().strftime('%H:%M:%S'),
        'boardId': str(board_id)
    }, broadcast=True)

@socketio.on('get_active_users')
def handle_get_active_users(data):
    board_id = str(data.get('board_id') or data.get('boardId'))
    if board_id in board_active_users:
        emit('active_users', list(board_active_users[board_id].values()), to=request.sid)

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    socketio.run(app, debug=True)
