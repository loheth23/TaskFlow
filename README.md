# ✨ TaskFlow – Smart Task Management

A simple, elegant, and intuitive task management application designed to help you organize your work, break down goals, and track your productivity.

TaskFlow makes managing daily tasks easier with a clean lavender-themed interface, secure authentication, and progress tracking.

## 🚀 Features

- **User Authentication** – Secure registration and login using JWT and password hashing.
- **Task Management** – Create, edit, delete, and organize tasks.
- **Task Steps** – Break larger tasks into smaller, manageable steps.
- **Progress Tracking** – Track task completion with automatic percentage calculations.
- **Task Priorities** – Organize tasks based on their importance.
- **Categories** – Group tasks into different categories.
- **Due Dates** – Set deadlines and keep track of upcoming tasks.
- **Important Tasks** – Mark important tasks for quick access.
- **Completed Tasks** – View and manage completed tasks.
- **Dashboard** – Get an overview of your productivity and task statistics.
- **Profile Management** – Update your account display name.
- **Responsive UI** – Clean lavender-themed interface.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure |
| CSS3 | Styling and UI |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend framework |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| JWT | Authentication |
| bcrypt | Password hashing |
| Vercel | Deployment |

## 📂 Project Structure

```text
TaskFlow/
│
├── public/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── index.html
│
├── src/
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── User.js
│   │   └── Task.js
│   └── routes/
│       ├── auth.js
│       └── tasks.js
│
├── server.js
├── package.json
├── .env.example
└── .gitignore
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
```

### 2. Navigate to the project directory

```bash
cd TaskFlow
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
PORT=3000
```

Replace the placeholder values with your own MongoDB Atlas connection string and JWT secret.

### 5. Start the application

For development:

```bash
npm run dev
```

For production:

```bash
npm start
```

Open your browser and visit:

```text
http://localhost:3000
```

## 🌐 Deployment

TaskFlow can be deployed using [Vercel](https://vercel.com/).

1. Push your project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Deploy the application.

Make sure MongoDB Atlas allows connections from your deployed backend.

## 🔐 Security

- Passwords are hashed using bcrypt.
- JWT-based authentication.
- HTTP-only authentication cookies.
- Protected API routes.
- User-specific task access.
- Environment variables used for sensitive credentials.

**Never commit your `.env` file or expose your database credentials.**

## 🎨 UI Theme

TaskFlow uses a clean lavender-inspired design focused on simplicity, readability, and productivity.

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome!

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Submit a pull request.

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.

---

**Built with ❤️ using Node.js, Express.js, and MongoDB.**
