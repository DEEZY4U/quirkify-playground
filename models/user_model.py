import os
from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from flask_bcrypt import Bcrypt
import binascii
from models import db
from models.board_model import board_user_association

bcrypt = Bcrypt()

class User(UserMixin, db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String, nullable=False)
    token = db.Column(db.String(128), unique=True, nullable=True)

    # New: boards shared with this user (including owned)
    shared_boards = db.relationship('Board', secondary=board_user_association, back_populates='shared_with')

    def set_password(self, password):
        """Set password using bcrypt hashing."""
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    def check_password(self, password):
        """Check password against hashed value."""
        return bcrypt.check_password_hash(self.password_hash, password)
    
    def generate_token(self):
        """Generates a random authentication token"""
        self.token = binascii.hexlify(os.urandom(24)).decode('utf-8')
        db.session.commit()

    def invalidate_token(self):
        """Invalidates the user's token"""
        self.token = None
        db.session.commit()
