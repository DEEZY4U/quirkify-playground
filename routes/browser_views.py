from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from models.board_model import Board
from flask_login import login_required, current_user
from models import db

browser_views = Blueprint('browser_views', __name__)

@browser_views.route('/boards/view')
@login_required
def boards_list():
    boards = Board.query.filter_by(created_by=current_user.id).all()
    return render_template('board_list.html', boards=boards)

@browser_views.route('/boards/create', methods=['POST'])
@login_required
def create_board():
    title = request.form.get('title')
    content = request.form.get('content', '')
    if not title:
        flash('Title is required.', 'error')
        return redirect(url_for('browser_views.boards_list'))
    new_board = Board(title=title, content=content, created_by=current_user.id)
    db.session.add(new_board)
    db.session.commit()
    return redirect(url_for('browser_views.board_whiteboard', id=new_board.id))

@browser_views.route('/boards/<int:id>/view')
@login_required
def board_whiteboard(id):
    board = Board.query.get(id)
    if not board or board.created_by != current_user.id:
        return render_template('404.html'), 404
    return render_template('whiteboard.html', board=board)

@browser_views.route('/boards/<int:id>/data', methods=['GET', 'PUT'])
@login_required
def board_drawing_data(id):
    board = Board.query.get(id)
    if not board or board.created_by != current_user.id:
        return jsonify({'error': 'Board not found or unauthorized access'}), 404
    if request.method == 'GET':
        return jsonify({'drawing_data': board.drawing_data or '[]'})
    elif request.method == 'PUT':
        data = request.get_json()
        board.drawing_data = data.get('drawing_data', '[]')
        db.session.commit()
        return jsonify({'message': 'Drawing data saved successfully'})