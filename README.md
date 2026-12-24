# SpendSmart

A personal finance tracker that looks like a sticker journal. Write down what you spend, see where your money goes, set monthly budgets and save up for the things you want.

**Live site: https://spendsmart-gurleen.onrender.com**

The site runs on a free plan and sleeps when nobody is using it, so the first visit can take about a minute to load.

![The Today page, with a receipt, category stickers and the no-spend challenge](screenshots/today.png)

## Features

- **Quick entry:** type `momos 80` and SpendSmart works out the price and guesses the category.
- **Sticker page:** each category is a sticker that grows as you spend more on it. Drag stickers around, or tap one to see what is inside.
- **No-spend challenge:** every day without spending earns a star.
- **Budgets:** set a monthly limit for each category and get a warning when you go over.
- **Savings goals:** put money aside and watch the bar fill up, with confetti when you reach the goal.
- **Spending habits:** see your biggest expense, your small buys, and your spending by weekday and by month.
- **Accounts:** everyone signs in and sees only their own data.
- **Works on phones** as well as laptops.

## Screenshots

| Budgets and goals | Habits and expenses |
|---|---|
| ![Budgets for each category beside savings goals](screenshots/plans.png) | ![Spending facts and charts beside the full list of expenses](screenshots/habits.png) |

## Built with

| Part | Technology |
|---|---|
| Frontend | HTML, CSS and JavaScript, with no framework |
| Backend | Node.js and Express |
| Database | SQLite on a laptop, Turso (libSQL) online |
| Hosting | Render |

## How it works

```mermaid
flowchart LR
    A[Browser: HTML, CSS, JavaScript] -- JSON requests --> B[Express server]
    B -- SQL --> C[(SQLite or Turso)]
```

The page never talks to the database directly. It sends requests to the server, which checks that you are logged in, checks the data, and then reads or saves it.

### API

| Method | Address | What it does |
|---|---|---|
| POST | `/api/signup` | Create an account |
| POST | `/api/login` | Log in |
| POST | `/api/logout` | Log out |
| GET | `/api/me` | Get the logged-in user's name |
| GET, POST | `/api/expenses` | List or add expenses |
| DELETE | `/api/expenses/:id` | Delete an expense |
| GET | `/api/budgets` | List budgets |
| PUT | `/api/budgets/:category` | Set a budget |
| GET, POST | `/api/goals` | List or add goals |
| PUT | `/api/goals/:id` | Put money into a goal |
| DELETE | `/api/goals/:id` | Delete a goal |

### Security

- Passwords are never stored. Only a salted scrypt hash is saved.
- Sessions use a random token in an HTTP-only cookie, and only a hash of that token is stored.
- Every query for expenses, budgets and goals is limited to the logged-in user.
- SQL values are passed as parameters, which protects against SQL injection.
- Login is blocked for up to 15 minutes after 5 wrong passwords for the same username.

## Run it on your computer

You need [Node.js](https://nodejs.org) (the LTS version) and Git.

```bash
git clone https://github.com/Gurleen1708/spendsmart.git
cd spendsmart
npm install
node server.js
```

Then open http://localhost:3000 and create an account. Your data is saved in a file called `spendsmart.db` in the project folder.

To use an online Turso database instead, set these environment variables before starting the server:

| Name | Value |
|---|---|
| `TURSO_DATABASE_URL` | Your database address, starting with `libsql://` |
| `TURSO_AUTH_TOKEN` | Your database token. Keep it secret |

## Project structure

```
spendsmart
├── server.js          Backend: API, login and database
├── package.json       Project details and packages
├── screenshots        Pictures used in this README
└── public
    ├── index.html     The journal page
    ├── login.html     The login page
    ├── style.css      Colours and layout
    ├── stickers.js    Sticker drawings and category words
    └── app.js         Makes the journal work
```

## Ideas for later

- Reset a forgotten password
- Edit an expense
- Download expenses as a spreadsheet
- Repeat monthly bills automatically

## Author

Made by Gurleen Kaur ([@Gurleen1708](https://github.com/Gurleen1708)), a first-year engineering student.
