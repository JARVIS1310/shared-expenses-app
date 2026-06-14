# Shared Expenses App

This is a Next.js full-stack application built to manage shared flatmate expenses, specifically designed to ingest and sanitize the problematic `expenses_export.csv` dataset.

## Features
- **CSV Anomaly Engine**: Parses expenses, detects duplicates, standardizes currencies, sanitizes whitespaces, and isolates missing payers/invalid data into a Quarantine Queue.
- **Time-Bound Balances**: Automatically excludes inactive flatmates (like Sam in March, or Meera in May) from EQUAL expense splits based on their `joinedAt` and `leftAt` timestamps.
- **Multi-Currency**: Converts USD trip expenses to INR.
- **Granular Transparency**: Every balance includes an exact array of the specific expenses and splits that led to the final number.

## Setup Instructions

1. **Prerequisites**: Ensure you have Node.js and npm installed.
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Database Setup**:
   The app uses SQLite for a portable relational database. Generate the Prisma client and push the schema:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
4. **Seed the Database**:
   Inject the flatmates (Aisha, Rohan, Priya, Meera, Sam) and their move-in/move-out timelines:
   ```bash
   npx tsx prisma/seed.ts
   ```
5. **Run the Application**:
   ```bash
   npm run dev
   ```
6. **Testing the Importer**:
   You can place `expenses_export.csv` into the root directory. The backend logic in `src/lib/importer.ts` and `src/lib/balanceEngine.ts` will parse the anomalies and log them.

## Deliverables Checklist
- [x] GitHub repository folder (Current directory)
- [x] README.md
- [x] SCOPE.md (Database Schema & Anomaly Log)
- [x] DECISIONS.md (Decision Log)
- [x] AI_USAGE.md (AI Tools and Corrections)
- [x] Import Engine / Balance Engine source code
