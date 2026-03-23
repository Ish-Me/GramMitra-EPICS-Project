# Gram Mitra 🏛️

A unified village complaint and service portal.

## Features
- User login & authentication
- Complaint submission
- Admin dashboard
- Status tracking

## Tech Stack
- Node.js
- Express.js
- MongoDB Atlas
- HTML, CSS, JavaScript

## Setup

1. Clone repo
2. Run:
   npm install
3. Create `.env`:
   MONGO_URI=your_uri
   JWT_SECRET=your_secret
4. Run:
   node server.js

## API
- POST /api/auth/login
- POST /api/complaints
- GET /api/complaints
