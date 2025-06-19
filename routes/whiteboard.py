from flask import Blueprint, render_template

whiteboard = Blueprint('whiteboard', __name__)

@whiteboard.route('/whiteboard')
def whiteboard_page():
    return render_template('whiteboard.html')
