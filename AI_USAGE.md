# AI Usage and Corrections Log

**AI Tools Used**: Gemini 3.1 Pro (Low) via the Antigravity Code Assistant.

## Key Prompts Used
- *Initialization*: "Build a Shared Expenses App using Next.js and SQLite. Define a Prisma schema supporting multi-currency, start and end dates for group members, and edge cases for anomalies."
- *Data Engine*: "Write a parsing function to deduplicate rows, normalize text casing, and convert USD to INR based on a fixed rate, logging all corrections to an array."
- *Balance Engine*: "Write an algorithm that takes an array of expenses and splits them equally, but dynamically excludes users whose `joinedAt` or `leftAt` dates do not overlap with the expense date."

## AI Corrections (When AI was wrong and how it was fixed)

1. **AI Misunderstood "Relational DBs only"**: Initially, the AI suggested using MongoDB (a NoSQL database) for faster development. I caught this by cross-referencing the prompt requirements and explicitly steered the architecture towards SQLite and Prisma to maintain strict relational constraints.
2. **AI Calculated Sam's Balance Wrong**: The AI originally wrote a balance engine that divided total expenses by the total number of members in the database (`group.members.length`). I corrected this by introducing the `activeMembers` filter logic inside `balanceEngine.ts` to ensure the divisor only counted people who lived in the flat on the specific `expense.date`.
3. **AI Ignored Negative Amounts**: The AI's initial CSV parser crashed or treated negative amounts as debt. I updated the parsing logic to explicitly categorize amounts `< 0` as `isRefund = true`, and updated the Balance Engine to credit the payer instead of debiting them.
