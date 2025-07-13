# Quirkify: Real-Time Collaborative Whiteboard

![Quirkify Logo](https://img.shields.io/badge/Quirkify-Real--Time%20Whiteboard-FF6EC7?style=for-the-badge&logo=sketch&logoColor=white)

Welcome to **Quirkify**, a modern, real-time collaborative whiteboard application built with Flask, Flask-SocketIO, and SQLAlchemy. Quirkify enables users to create, share, and collaborate on digital whiteboards with live chat, drawing, and board management features—all wrapped in a beautiful, responsive UI.

---

## 🚀 Features

- **Real-Time Drawing:** Draw on a shared canvas with instant updates for all collaborators.
- **Live Chat:** Communicate with other users on the board in real time.
- **Board Management:** Create, view, and manage multiple boards.
- **Board Sharing:** Share boards with other users by username or email.
- **User Authentication:** Secure signup, login, and logout with hashed passwords and token-based API access.
- **Persistent Storage:** All boards, drawings, and user data are stored in a SQLite database.
- **Access Control:** Only users with access can view or edit a board.
- **Active User Presence:** See who is currently active on your board.
- **Undo/Redo & Eraser Tools:** (Planned) Enhance your drawing experience.
- **Responsive Design:** Works beautifully on desktop and mobile devices.
- **Modern UI:** Neon-inspired, animated branding and a clean, intuitive interface.

---

## 🏗️ Project Structure

```
real_time_whiteboard/
├── models/
│   ├── __init__.py
│   ├── board_model.py
│   └── user_model.py
├── routes/
│   ├── __init__.py
│   ├── auth.py
│   ├── board_api.py
│   ├── browser_views.py
│   └── whiteboard.py
├── static/
│   └── js/
│       └── whiteboard.js
├── templates/
│   ├── 404.html
│   ├── board_detail.html
│   ├── board_list.html
│   ├── login.html
│   ├── signup.html
│   └── whiteboard.html
├── utils/
│   └── auth.py
├── run.py
└── README.md
```

---

## 🛠️ Tech Stack

- **Backend:** Python, Flask, Flask-SocketIO, Flask-Login, Flask-Migrate, Flask-RESTful, SQLAlchemy, SQLite
- **Frontend:** HTML5, CSS3, JavaScript (ES6), Socket.IO, Font Awesome
- **Authentication:** Secure password hashing (bcrypt), token-based API authentication
- **Real-Time:** WebSockets via Flask-SocketIO

---

## ✨ Key Components

### 1. User Authentication
- Secure signup and login with hashed passwords.
- Token-based authentication for API endpoints.
- Session management with Flask-Login.

### 2. Board Management
- Create, view, and delete boards.
- Boards can be shared with other users.
- Each board stores its own drawing data and access list.

### 3. Real-Time Whiteboard
- Draw lines, erase, and save your work.
- All drawing actions are broadcast to connected users in real time.
- Drawing data is persisted and reloaded on page refresh.

### 4. Live Chat
- Chat with other users on the same board.
- Messages are displayed in a stylish card format with sender, timestamp, and message content.
- Only users with access to the board can participate.

### 5. Active User Presence
- See a live list of users currently viewing or editing the board.
- User presence is updated in real time as users join or leave.

### 6. API Endpoints
- RESTful API for board CRUD operations and drawing data.
- Protected with token-based authentication.

---

## 📝 Usage

### 1. Setup & Installation

```bash
git clone https://github.com/yourusername/real_time_whiteboard.git
cd real_time_whiteboard
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Database Migration

```bash
flask db init
flask db migrate
flask db upgrade
```

### 3. Run the Application

```bash
python run.py
```

The app will be available at [http://127.0.0.1:5000](http://127.0.0.1:5000).

---

## 👤 User Guide

### Signup & Login
- Visit `/signup` to create a new account.
- Login at `/login` to access your boards.

### Boards
- Create a new board from the board list page.
- Click a board to open the collaborative whiteboard.

### Sharing
- Share a board with other users by entering their username or email in the share form.

### Drawing & Chat
- Use the toolbar to pick colors, line width, eraser, and save your work.
- Chat in real time with other users in the chat panel.

### Presence
- See who is active on your board in the "Active" user list.

---

## 🔒 Security

- Passwords are hashed using bcrypt.
- API endpoints require a valid token (sent via header or cookie).
- Only authorized users can access or modify boards.

---

## 🧩 Extending & Customizing

- **Add More Drawing Tools:** Extend `whiteboard.js` for shapes, text, or images.
- **Integrate More Auth Providers:** Add OAuth or SSO support.
- **Deploy to Production:** Use Gunicorn, Nginx, and a production database.

---

## 🐞 Troubleshooting

- **Socket.IO Connection Issues:** Ensure the backend is running and CORS is configured.
- **Database Errors:** Run migrations and check your SQLite file permissions.
- **Board Not Found:** Make sure you have access to the board or it exists.

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgements

- [Flask](https://flask.palletsprojects.com/)
- [Flask-SocketIO](https://flask-socketio.readthedocs.io/)
- [Socket.IO](https://socket.io/)
- [Font Awesome](https://fontawesome.com/)
- [Poppins & Pacifico Fonts](https://fonts.google.com/)

---

## 💡 Inspiration

Quirkify is inspired by the need for simple, beautiful, and real-time collaboration tools for teams, classrooms, and creative minds.

---

**Made with ❤️ by Aman Saurav**
