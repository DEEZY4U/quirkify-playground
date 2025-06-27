from flask import Blueprint, jsonify, render_template, redirect, url_for, request, flash, make_response
from flask_login import login_user, logout_user, login_required
from models.user_model import db, User

auth = Blueprint('auth', __name__)

@auth.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form['username']
        email = request.form['email']
        password = request.form['password']

        if not username or not email or not password:
            flash('All fields are required. Please fill out the form completely.', 'error')
            return redirect(url_for('auth.signup'))

        existing_user_by_username = User.query.filter_by(username=username).first()
        existing_user_by_email = User.query.filter_by(email=email).first()

        if existing_user_by_username:
            flash('Username is already taken. Please choose a different one.', 'error')
            return redirect(url_for('auth.signup'))

        if existing_user_by_email:
            flash('Email is already registered. Please use a different email.', 'error')
            return redirect(url_for('auth.signup'))
        
        new_user = User(username=username, email=email)
        new_user.set_password(password)
        db.session.add(new_user)
        db.session.commit()

        flash('Account created successfully! Please log in.', 'success')
        return redirect(url_for('auth.login'))

    return render_template('signup.html')

@auth.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']

        if not email or not password:
            flash('Both email and password are required. Please fill out the form.', 'error')
            return redirect(url_for('auth.login'))

        user = User.query.filter_by(email=email).first()

        if user and user.check_password(password):
            user.generate_token()
            login_user(user)
            response = make_response(redirect(url_for('browser_views.boards_list')))
            response.set_cookie('token', user.token, httponly=True, secure=False)
            flash('Login successful!', 'success')
            return redirect(url_for('browser_views.boards_list'))
        else:
            flash('Invalid email or password. Please try again.', 'error')

    return render_template('login.html')

@auth.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been logged out.', 'success')
    return redirect(url_for('auth.login'))

@auth.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400
    
    user = User.query.filter_by(email=email).first()
    if user and user.check_password(password):
        user.generate_token()
        return jsonify({
            'message': 'Login successful',
            'token': user.token
        }), 200
    
    return jsonify({'error': 'Invalid email or password'}), 401
