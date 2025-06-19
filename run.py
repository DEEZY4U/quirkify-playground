import sys

sys.dont_write_bytecode = True

from flask import Flask
from models import db, bcrypt
from flask_login import LoginManager
from flask_migrate import Migrate

app = Flask(__name__)

app.config['SECRET_KEY'] = 'sauravam'
app.config["SQLALCHEMY_DATABASE_URI"] = 'sqlite:///app.db'
app.config["SQLALCHEMY_TRACK_MODIFICATION"] = False

# Initialize SQLAlchemy
db.init_app(app)

# Initialize Flask-Migrate
migrate = Migrate(app, db)

# Flask-Login Setup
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
app.register_blueprint(main)
app.register_blueprint(auth)
app.register_blueprint(whiteboard)

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=True)
