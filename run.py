import sys
sys.dont_write_bytecode = True

from flask import Flask
from models import db, bcrypt
from flask_login import LoginManager
from flask_migrate import Migrate
from flask_socketio import SocketIO, emit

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
    connected_clients.discard(request.sid)
    print(f"Client disconnected: {request.sid}")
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

@socketio.on('chat_message')
def handle_chat_message(data):
    emit('chat_message', {
        'username': current_user.username if current_user.is_authenticated else 'Anonymous',
        'message': data['message'],
        'timestamp': datetime.now().strftime('%H:%M:%S')
    }, broadcast=True)

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    socketio.run(app, debug=True)
