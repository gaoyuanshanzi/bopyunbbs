# BBS App

A text-based Bulletin Board System (BBS) built with Next.js 15, PostgreSQL (Neon), and Tailwind CSS.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   - Copy `.env.example` to `.env.local`
   - Fill in your Neon PostgreSQL `DATABASE_URL` (use the -pooler endpoint)

3. **Initialize database:**
   - Run the app: `npm run dev`
   - Visit `http://localhost:3000/api/init` to create tables

4. **Start development server:**
   ```bash
   npm run dev
   ```

## Features

- 📋 Post list with pagination and search
- ✍️ Write, edit, delete posts (password-protected)
- 💬 Hierarchical comments (nested replies)
- 🔐 Admin login (bypasses password checks)
- 🌐 Korean UI

## Admin

- URL: `/admin`
- ID: `samuelhyun`
- Password: `123jesus`

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Database:** PostgreSQL via Neon.tech (`@neondatabase/serverless`)
- **Auth:** bcryptjs password hashing, httpOnly cookie for admin
- **Styling:** Tailwind CSS v3
- **Language:** TypeScript
