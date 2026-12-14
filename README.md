# DailyMiles – Public Transport Journey Tracker

DailyMiles is a web-based journey tracking application that helps users record their daily commutes, monitor travel expenses, compare routes, and understand their travel patterns through analytics.

## Features

- **User Authentication** – Register, log in, log out, and reset passwords.
- **Dashboard** – View an overview of your journeys, spending, and travel statistics.
- **Add Journey** – Record journeys with dates, starting points, destinations, transport modes, costs, duration, and distance.
- **My Routes** – View and organize frequently travelled routes.
- **Journey History** – Search, filter, edit, and delete journey records.
- **Analytics** – Explore monthly spending, transport mode usage, route statistics, and weekday travel trends.
- **CSV Export** – Export journey history.
- **Account Management** – Update profile details and account status.
- **Theme Settings** – Choose light, dark, or system theme.

## Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS
- Lucide React

### Backend
- Python
- Flask
- Flask-CORS
- Flask-Session
- SQLite

### Other Services
- Resend – Password reset emails

## Project Structure

```text
DailyMiles/
├── backend/
│   ├── app.py
│   ├── auth.py
│   ├── database.py
│   ├── analytics.py
│   ├── requirements.txt
│   └── ...
├── src/
│   ├── components/
│   ├── App.jsx
│   ├── api.js
│   └── ...
├── public/
├── index.html
├── package.json
├── .gitignore
└── README.md
```

## Running the Project Locally

### Prerequisites
- Python
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/OWNER/DailyMiles.git
cd DailyMiles
```

Replace `OWNER` with your GitHub username.

### 2. Set up the backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file in the `backend` folder and configure the required environment variables, including your Flask secret key and Resend API key.

### 3. Start the backend

```powershell
python app.py
```

The Flask backend runs locally at:

`http://127.0.0.1:5000`

### 4. Set up the frontend

Open a second terminal:

```powershell
cd DailyMiles
npm install
npm run dev
```

The frontend runs locally at:

`http://localhost:5173`

## Security

- Environment variables and API keys should be stored in `.env` files.
- Database files and virtual environments should not be committed to Git.
- Never publish API keys, passwords, or other private credentials.

## Future Improvements

- Deploy the application online.
- Add interactive route maps.
- Improve route comparison and travel insights.
- Add more transport-related statistics.

---

**DailyMiles** – Track your journeys. Understand your travel. Make every mile count.