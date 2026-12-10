# TrueBid — Full-Stack Online Auction Platform

TrueBid is a full-stack online auction web application built with **React (Vite)** on the frontend, **FastAPI & SQLAlchemy** on the backend, and **PostgreSQL (Neon)** for persistent storage. It supports role-based access for **Bidders** and **Auctioneers**, live auction browsing, bidding, watchlists, leaderboards, and commission tracking.

---

## Live Application & API Links

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Frontend Web App** | Netlify | [https://truebid22.netlify.app](https://truebid22.netlify.app) |
| **Backend REST API** | Render | [https://truebid.onrender.com](https://truebid.onrender.com) |
| **Interactive API Docs (Swagger UI)** | Render / FastAPI | [https://truebid.onrender.com/docs](https://truebid.onrender.com/docs) |
| **Database** | Neon | Managed Serverless PostgreSQL |

---

## Key Features

### Role-Based User Accounts
* **Bidders:** Browse active, upcoming, and closed auctions, place real-time bids, and save items to a personal watchlist.
* **Auctioneers:** Register with bank payout details (`bank_name`, `account_number`, `account_holder_name`, `ifsc_code`, and optional `phonepe_number`), create and manage auction listings, upload item images, and track commissions.

### Core Modules
* **Authentication & Authorization (`/auth`):** JWT-based user registration and login (`Bearer` token stored in `localStorage` under `truebid_token`).
* **Auctions Management (`/auctions`):** Filter auctions by status (`All`, `Active`, `Upcoming`, `Closed`), search listings, and view detailed auction pages.
* **Bidding Engine (`/bids`):** Place and validate bids against current auction status and minimum bid increments.
* **Watchlist (`/watchlist`):** Bookmark and monitor auctions of interest.
* **Leaderboard (`/leaderboard`):** View top bidders and platform activity rankings.
* **Commission & Payouts (`/commission`):** Calculate and track platform commissions on completed auctions.
* **Media Uploads (`/uploads`):** Upload and serve auction item images via `/uploads/auctions`.

---

## Tech Stack

### Frontend (`truebid-frontend`)
* **Framework:** React + Vite
* **Routing:** React Router (`react-router-dom`)
* **HTTP Client:** Axios (with automatic JWT `Authorization` header interceptor)
* **Styling & Icons:** Tailwind CSS, Lucide React (`lucide-react`)
* **Hosting:** Netlify

### Backend (`backend`)
* **Framework:** FastAPI (Python)
* **ORM & Validation:** SQLAlchemy, Pydantic
* **Database:** PostgreSQL (Neon)
* **Static File Serving:** FastAPI `StaticFiles` for uploaded auction assets
* **Hosting:** Render

---

## Project Structure

```text
TrueBid/
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy models (user, auction, auctioneer_profile, bid, watchlist)
│   │   ├── routers/         # FastAPI routers (auth, users, auctions, bids, watchlist, leaderboard, commission, uploads)
│   │   ├── database.py      # Database engine and session configuration
│   │   └── main.py          # FastAPI app entrypoint, CORS middleware, router registration
│   └── uploads/auctions/    # Uploaded auction item images
├── truebid-frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js    # Axios instance, VITE_API_URL resolution, asset URL helper
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # AuthContext for session & token state
│   │   ├── pages/           # Auctions, Register, Login, Leaderboard, Info pages
│   │   └── main.jsx         # React application root
│   ├── index.html
│   └── package.json
└── README.md
```

### Try It Yourself (Clone & Run Locally)

Follow these steps to clone the repository and run **TrueBid** locally on your machine.

### 1. Clone the Repository

```bash
git clone https://github.com/Sakshipatade/TrueBid.git
cd TrueBid
```

### 2. Set Up and Start the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv

# Linux / macOS
source venv/bin/activate

# Windows
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend/` directory and configure the following environment variables:

```env
DATABASE_URL=your_database_url
SECRET_KEY=your_secret_key
ALGORITHM=your_algorithm
ACCESS_TOKEN_EXPIRE_MINUTES=your_expiry_time
```

Start the backend server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- **API Base URL:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive API Documentation (Swagger):** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 3. Set Up and Start the Frontend

Open a second terminal window and navigate to the frontend directory:

```bash
cd truebid-frontend
```

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

**Optional:** To configure a specific backend URL, create a `.env` file inside `truebid-frontend/`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Alternatively, you can use the deployed backend:

```env
VITE_API_URL=https://truebid.onrender.com
```

### 4. Test the Application

Open the application in your browser:

**Frontend:** [http://localhost:5173](http://localhost:5173)

You can explore the following features:

- Register as a Bidder or Auctioneer.
- Provide bank and IFSC details during Auctioneer registration.
- Browse available auctions.
- Search and filter auction listings.
- Place bids on active auctions.
- Create and manage auction listings.

---

## Deployment Architecture

TrueBid uses separate deployment platforms for its frontend and backend.

### Frontend Deployment – Netlify

| Configuration | Value |
| --- | --- |
| Platform | Netlify |
| Base Directory | `truebid-frontend` |
| Build Command | `npm run build` |
| Publish Directory | `dist` |
| Environment Variable | `VITE_API_URL=https://truebid.onrender.com` |

**SPA Routing:** Client-side routes such as `/auctions`, `/register`, and `/login` are configured to resolve correctly, including on page refresh.

### Backend Deployment – Render

| Configuration | Value |
| --- | --- |
| Platform | Render |
| Runtime | Python Web Service |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

**CORS Configuration (`app/main.py`):**

The backend explicitly allows requests from the following origins:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `https://truebid22.netlify.app`

This configuration enables communication between the deployed frontend and backend while supporting local development.

---

## Project Preview

![TrueBid Preview](./assests/truebid.png)