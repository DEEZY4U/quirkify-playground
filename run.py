import sys
sys.dont_write_bytecode = True

from flask import Flask
from models import db, bcrypt  # Import database and bcrypt from models/__init__.py
from flask_login import LoginManager
from flask_migrate import Migrate
from flask_socketio import SocketIO

# Initialize Flask app
app = Flask(__name__)

# App configuration
app.config['SECRET_KEY'] = 'sauravam'  # Replace with a secure key in production
app.config["SQLALCHEMY_DATABASE_URI"] = 'sqlite:///app.db'
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

# Initialize Flask extensions
db.init_app(app)  # SQLAlchemy
bcrypt.init_app(app)  # Bcrypt for password encryption
migrate = Migrate(app, db)  # Flask-Migrate
socketio = SocketIO(app, cors_allowed_origins="*")  # Flask-SocketIO
login_manager = LoginManager()  # Flask-Login
login_manager.init_app(app)
login_manager.login_view = 'auth.login'  # Redirect to login page if unauthorized

# User loader for Flask-Login
@login_manager.user_loader
def load_user(user_id):
    from models.user import User  # Import the User model
    return User.query.get(int(user_id))

# Register blueprints
from routes import main
from routes.auth import auth
from routes.whiteboard import whiteboard
from routes import socket_events  # Import Socket.IO events
app.register_blueprint(main)
app.register_blueprint(auth)
app.register_blueprint(whiteboard)

# Create database tables if they don't already exist
with app.app_context():
    db.create_all()

# Run the app with Flask-SocketIO
if __name__ == '__main__':
    socketio.run(app, debug=True)
