import sys

sys.dont_write_bytecode = True

from flask import Flask
from routes import main
from models.user_model import db, User
from flask_login import LoginManager
from routes.auth import auth

app = Flask(__name__)

app.config['SECRET_KEY'] = 'sauravam'
app.config["SQLALCHEMY_DATABASE_URI"] = 'sqlite:///app.db'
app.config["SQLALCHEMY_TRACK_MODIFICATION"] = False

db.init_app(app)

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'auth.login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

app.register_blueprint(main)
app.register_blueprint(auth)

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=True)
