from flask import request, jsonify
from flask_restful import Resource, Api
from models import db
from models.board_model import Board
from flask_login import current_user, login_required
from utils.auth import token_required

def init_api(app):
    api = Api(app)
    api.add_resource(BoardListAPI, '/api/boards')
    api.add_resource(BoardAPI, '/api/boards/<int:id>')
    api.add_resource(BoardDataAPI, '/api/boards/<int:id>/data')

class BoardListAPI(Resource):
    @token_required
    def get(self, user):
        boards = Board.query.filter_by(created_by=user.id).all()
        response = [{
            'id': board.id,
            'title': board.title,
            'content': board.content,
            'created_at': board.created_at.isoformat() if board.created_at else None,
            'updated_at': board.updated_at.isoformat() if board.updated_at else None
        } for board in boards]
        return response, 200

    
    @token_required
    def post(self, user):
        data = request.get_json()
        if 'title' not in data or not data['title']:
            return {'error': 'Title is required'}, 400
        
        new_board = Board(
            title = data['title'],
            content = data.get('content', ''),
            created_by = user.id
        )
        db.session.add(new_board)
        db.session.commit()
        return {
            'message': 'Board created successfully',
            'board': {
                'id': new_board.id,
                'title': new_board.title,
                'content': new_board.content,
                'created_at': new_board.created_at.isoformat(),
                'updated_at': new_board.updated_at.isoformat()
            }
        }, 201
    
class BoardAPI(Resource):
    @token_required
    def get(self, id, user):
        board = Board.query.get(id)
        if not board or board.created_by != user.id:
            return {'error': 'Board not found or unauthorized access'}, 404
        
        return {
            'id': board.id,
            'title': board.title,
            'content': board.content,
            'created_at': board.created_at.isoformat(),
            'updated_at': board.updated_at.isoformat()
        }, 200
    
    @token_required
    def put(self, id, user):
        board = Board.query.get(id)
        if not board or board.created_by != user.id:
            return {'error': 'Board not found or unauthorized access'}, 404
        
        data = request.get_json()
        if 'title' in data:
            board.title = data['title']
        if 'content' in data:
            board.content = data['content']
        db.session.commit()
        return {
            'message': 'Board updated successfully',
            'board': {
                'id': board.id,
                'title': board.title,
                'content': board.content,
                'created_at': board.created_at.isoformat(),
                'updated_at': board.updated_at.isoformat()
            }
        }
    
    @token_required
    def delete(self, id, user):
        board = Board.query.get(id)
        if not board or board.created_by != user.id:
            return {'error': 'Board not found or unauthorized access'}, 404
        
        db.session.delete(board)
        db.session.commit()
        return {'message': 'Board deleted successfully'}

class BoardDataAPI(Resource):
    @token_required
    def get(self, id, user):
        board = Board.query.get(id)
        if not board or board.created_by != user.id:
            return {'error': 'Board not found or unauthorized access'}, 404
        
        return {
            'id': board.id,
            'drawing_data': board.drawing_data
        }, 200
    
    @token_required
    def post(self, id, user):
        board = Board.query.get(id)
        if not board or board.created_by != user.id:
            return {'error': 'Board not found or unathorized access'}, 404
        
        data = request.get_json()
        if 'drawing_data' not in data:
            return {'error': 'Missing drawing_data field'}, 400
        
        board.drawing_data = data['drawing_data']
        db.session.commit()

        return {'message': 'Drawing Data saved successfully'}, 200
