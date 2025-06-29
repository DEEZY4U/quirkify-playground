from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from models.board_model import Board
from flask_login import login_required, current_user
from models import db

browser_views = Blueprint('browser_views', __name__)

@browser_views.route('/boards/view')
@login_required
def boards_list():
    # Show boards owned by or shared with the user
    boards = Board.query.join(Board.shared_with).filter(Board.shared_with.any(id=current_user.id)).all()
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
    # Add creator to shared_with
    new_board.shared_with.append(current_user)
    db.session.add(new_board)
    db.session.commit()
    return redirect(url_for('browser_views.board_whiteboard', id=new_board.id))

@browser_views.route('/boards/<int:id>/view')
@login_required
def board_whiteboard(id):
    board = Board.query.get(id)
    # Only allow if user is in shared_with
    if not board or current_user not in board.shared_with:
        return render_template('404.html'), 404
    # Get list of users with access (for display)
    users_with_access = board.shared_with
    return render_template('whiteboard.html', board=board, users_with_access=users_with_access)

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

@browser_views.route('/boards/<int:id>/share', methods=['POST'])
@login_required
def share_board(id):
    board = Board.query.get(id)
    if not board or current_user not in board.shared_with:
        flash('You do not have permission to share this board.', 'error')
        return redirect(url_for('browser_views.boards_list'))
    username_or_email = request.form.get('username_or_email')
    from models.user_model import User
    user = User.query.filter((User.username == username_or_email) | (User.email == username_or_email)).first()
    if not user:
        flash('User not found.', 'error')
    elif user in board.shared_with:
        flash('User already has access.', 'info')
    else:
        board.shared_with.append(user)
        db.session.commit()
        flash(f'Board shared with {user.username}.', 'success')
    return redirect(url_for('browser_views.board_whiteboard', id=id))