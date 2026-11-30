# CampusSwap — Student Marketplace & Exchange Platform

CampusSwap is a full-stack student marketplace where students can list useful campus items, search listings, and send/receive exchange requests. An admin can manage users and moderate listings.

## Technology

- Frontend: React, Vite, HTML, CSS
- Backend: Node.js, Express.js
- Database: MongoDB Community Server with Mongoose ODM
- Authentication: bcryptjs password hashing and JWT bearer tokens

## Project structure

```text
CampusSwap/
├── backend/
│   ├── scripts/              # Demo data and admin account utilities
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── middleware/       # JWT authentication and error handling
│   │   ├── models/            # Mongoose User, Listing, ExchangeRequest
│   │   ├── routes/            # REST API routes
│   │   ├── utils/             # Response serializers
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/                  # React UI, API helper and styles
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Requirements

1. Node.js 18 or newer and npm.
2. MongoDB Community Server installed and running locally.
3. A browser (Chrome, Edge, Firefox, etc.).

## Run locally on Windows

### 1. Start MongoDB

Make sure the MongoDB Community Server service is running. The default local connection used here is:

```text
mongodb://127.0.0.1:27017/campusswap
```

No SQL file or MySQL server is required. MongoDB creates the `campusswap` database and collections when the application first writes data.

### 2. Configure and start the backend

Open PowerShell in the `CampusSwap/backend` folder:

```powershell
npm install
Copy-Item .env.example .env
```

Open `.env` and set a private random `JWT_SECRET` containing at least 32 characters. Keep the default `MONGO_URI` for a local MongoDB installation unless your local configuration uses another address.

Run the backend unit tests (optional but recommended), then start the API:

```powershell
npm test
npm run dev
```

Expected terminal output includes `MongoDB connected: campusswap` and `CampusSwap API listening on http://localhost:5000`.

Check the API in a browser or Postman:

```text
GET http://localhost:5000/api/health
```

### 3. Configure and start the frontend

Open a second PowerShell terminal in `CampusSwap/frontend`:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The frontend `.env` defaults to the local backend API URL.

## Optional demo data

To create one demo student and four sample listings, stop neither server; open another terminal in `backend` and run:

```powershell
npm run seed
```

Demo student login:

- Email: `demo@campusswap.local`
- Password: `Student123!`

Use this only for a local demonstration. Do not deploy the demo credentials to a public server.

## Create an admin account

From the `backend` folder:

```powershell
npm run create-admin -- "Campus Admin" admin@example.com StrongPassword123
```

Replace the example email and password with your own. The password must contain at least 8 characters. This script creates or updates that account with the `admin` role. Do not make a normal student account an admin by editing browser storage; the role is read from the database and checked by the API.

## Main features

### Student

- Register and log in securely.
- Browse active listings and search by title or description.
- Filter by Books, Notes, Electronics, Stationery, Hostel and Other.
- Create, edit and remove your own listings.
- Add an optional image URL; valid image URLs are shown on listing cards.
- Send exchange requests to another listing owner.
- View sent and received requests; listing owners can accept or reject pending requests.

### Admin

- View registered users and their account status.
- Activate or deactivate student accounts (admins cannot deactivate themselves).
- View all listings and remove listings that violate marketplace rules.
- Admin routes require a valid JWT for a database account with the `admin` role.

## API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health check |
| POST | `/auth/register` | Public | Create student account |
| POST | `/auth/login` | Public | Log in and receive JWT |
| GET | `/users/me` | Student | Get current profile |
| PUT | `/users/me` | Student | Update profile name |
| GET | `/listings` | Public | Browse/search/filter active listings |
| GET | `/listings/:id` | Public | Get one active listing |
| POST | `/listings` | Student | Create listing |
| PUT | `/listings/:id` | Owner/Admin | Edit listing |
| DELETE | `/listings/:id` | Owner/Admin | Soft-remove listing |
| POST | `/requests` | Student | Send exchange request |
| GET | `/requests/sent` | Student | View sent requests |
| GET | `/requests/received` | Student | View received requests |
| PATCH | `/requests/:id/status` | Listing owner | Accept or reject pending request |
| GET | `/admin/users` | Admin | View users |
| PATCH | `/admin/users/:id/status` | Admin | Activate/deactivate user |
| GET | `/admin/listings` | Admin | View all listings |
| DELETE | `/admin/listings/:id` | Admin | Moderate listing |

For protected endpoints, send this header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

JSON request examples:

**Create listing**

```json
{
  "title": "Engineering Mathematics Textbook",
  "description": "Good condition, pickup on campus.",
  "category": "Books",
  "price": 250,
  "condition": "Good",
  "image_url": "https://example.com/book.jpg"
}
```

**Send exchange request**

```json
{
  "listing_id": "MONGODB_LISTING_OBJECT_ID",
  "message": "Hi, I am interested in this item. Is it available?"
}
```

**Respond to request**

```json
{ "status": "accepted" }
```

## Data models

- **User:** name, unique email, password hash, role (`student` or `admin`), active flag, timestamps.
- **Listing:** owner reference, title, description, category, price, condition, optional image URL, status (`active` or `removed`), timestamps.
- **ExchangeRequest:** listing reference, requester reference, owner reference, message, status (`pending`, `accepted`, `rejected`), timestamps.

Passwords are hashed with bcrypt before storage. JWT secrets and database connection settings belong in the backend `.env` file and must never be committed to GitHub. Listings are soft-deleted by changing their status to `removed` so that request history can retain its references.

## Troubleshooting

- **MongoDB connection refused:** start the MongoDB Community Server service and verify `MONGO_URI` in `backend/.env`.
- **JWT_SECRET error:** set a random secret at least 32 characters long in `backend/.env`, then restart the backend.
- **Frontend cannot reach API:** confirm backend is running on port 5000 and `frontend/.env` contains `VITE_API_URL=http://localhost:5000/api`.
- **Port already in use:** stop the other process using that port or change `PORT` in backend `.env` and update the frontend API URL if needed.
- **Admin page not visible:** create an admin account using the script above, then log in with that account.

## Before submission

- Run the backend and frontend using the steps above.
- Test registration, login, creating/editing/removing a listing, search/filter, exchange request, accept/reject, and admin moderation.
- Capture your own screenshots of the running application and Postman/API tests for your report. Screenshots are not fabricated or bundled as if they were actual test evidence.
- Include your own project details, team details, course details and faculty requirements in the final college report.
