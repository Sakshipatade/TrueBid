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