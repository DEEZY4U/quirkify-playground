from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timezone
from models import db

class Board(db.Model):
    __tablename__ = 'boards'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    content = db.Column(db.Text, nullable=True)
    drawing_data = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=datetime.now(timezone.utc), onupdate=datetime.now(timezone.utc))\
    
    # Foreign key to associate the board with the user who created it.
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)

    # Relationship to allow easy access to the user
    user = db.relationship('User', backref='boards')

    def __repr__(self):
        return f'<Board {self.title}>'
