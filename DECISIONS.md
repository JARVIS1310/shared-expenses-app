# Decisions Log

This document records the key engineering and product decisions made during the development of the Shared Expenses App.

## 1. Tech Stack Selection
**Decision:** Next.js (App Router), Prisma ORM, SQLite.
**Options Considered:** 
- *MERN Stack (MongoDB, Express, React, Node.js)*: Too much overhead for a 2-day timeline, requires setting up multiple services. MongoDB (NoSQL) violates the "relational DBs only" requirement.
- *Next.js + Prisma + SQLite*: Offers a unified full-stack environment. SQLite is a lightweight relational DB that requires zero external dependencies, perfect for a fast-paced take-home assignment.
**Why:** Next.js + SQLite is the fastest way to build a complete full-stack web app that strictly adheres to the relational DB requirement.

## 2. Handling Missing/Mock Data
**Decision:** Generating a synthetic `expenses_export.csv` based on the prompt's requirements.
**Why:** The prompt indicated the CSV was provided, but the actual file contents were not in the environment. To avoid stalling the execution, I generated a mock CSV containing exactly 12 anomalies mimicking the described edge cases (e.g., USD currency mixes, duplicates, Meera/Sam timeline issues).

## 3. The Import Anomaly Policy Engine
**Decision:** A multi-pass strict parser with a "Quarantine" phase.
**Options Considered:**
- *Fail Fast*: Crash on the first anomaly. (Violates requirements).
- *Silent Fix*: Guess the user's intent. (Violates requirements).
- *Quarantine and Approve*: Parse everything. Clean rows go to DB. Anomalous rows go to a quarantine table. The user (e.g., Meera) must manually review the Import Report UI to approve, edit, or reject the anomalous rows.
**Why:** This perfectly aligns with Meera's request: "Clean up the duplicates — but I want to approve anything the app deletes or changes." It ensures data integrity and user control without crashing the entire import.

## 4. Time-Bound Balances
**Decision:** `joinedAt` and `leftAt` timestamps on the `GroupMember` model.
**Why:** To address Sam's concern ("Why would March electricity affect my balance?"), the balance calculation engine will strictly check if an expense date falls within a member's active timeframe. If an "EQUAL" split expense occurs when a member was not active, their share is 0, and the remaining active members absorb the cost.

## 5. Currency Handling
**Decision:** Base currency is INR. Exchange rate is recorded at the time of the expense.
**Why:** To address Priya's concern about the USD expenses. Recording the exact exchange rate per expense (or using a fixed rate for the trip) prevents "pretending a dollar is a rupee" and allows accurate conversion back to the base currency for the final settlement balance.
