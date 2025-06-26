from flask import request, jsonify
from functools import wraps
from models.user_model import User

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None

        # Get token from Authorization header or cookies
        if 'Authorization' in request.headers:
            auth_header = request.headers.get('Authorization')
            parts = auth_header.split(' ')
            if len(parts) == 2 and parts[0].lower() == 'bearer':
                token = parts[1]

        if not token:
            token = request.cookies.get('token')

        if not token:
            return jsonify({'error': 'Unauthorized: Token is missing or invalid'}), 401

        # Validate the token
        user = User.query.filter_by(token=token).first()
        if not user:
            return jsonify({'error': 'Unauthorized: Invalid or expired token'}), 401

        if len(args) > 0 and hasattr(args[0], '__class__'):
            return f(*args, user=user, **kwargs)
        else:
            return f(user, *args, **kwargs)
    return decorated