# Scope & Anomaly Log

## Database Schema

```prisma
model User {
  id       String        @id @default(uuid())
  name     String
  email    String        @unique
  groups   GroupMember[]
  payments Expense[]     @relation("Payer")
  splits   ExpenseSplit[]
}

model Group {
  id       String        @id @default(uuid())
  name     String
  members  GroupMember[]
  expenses Expense[]
}

model GroupMember {
  id       String    @id @default(uuid())
  userId   String
  groupId  String
  joinedAt DateTime  @default(now())
  leftAt   DateTime?
  user     User      @relation(fields: [userId], references: [id])
  group    Group     @relation(fields: [groupId], references: [id])
}

model Expense {
  id                 String         @id @default(uuid())
  groupId            String
  description        String
  date               DateTime
  currency           String         @default("INR")
  totalAmount        Float
  exchangeRateToBase Float          @default(1.0)
  payerId            String
  type               String         // "EXPENSE" or "SETTLEMENT"
  splits             ExpenseSplit[]
  payer              User           @relation("Payer", fields: [payerId], references: [id])
  group              Group          @relation(fields: [groupId], references: [id])
}

model ExpenseSplit {
  id          String   @id @default(uuid())
  expenseId   String
  userId      String
  amountOwed  Float
  splitType   String   // "EQUAL", "EXACT", "PERCENTAGE"
  expense     Expense  @relation(fields: [expenseId], references: [id])
  user        User     @relation(fields: [userId], references: [id])
}
```

## Anomaly Detection Log (The 12 Problems)

The system detects the following anomalies when parsing `expenses_export.csv`:

1.  **Inconsistent Date Formats**
    *   *Detection*: Regex matching on various date strings (DD-MMM-YYYY vs MM/DD/YYYY).
    *   *Policy*: Standardize to ISO 8601. If completely unparseable, flag as `INVALID_DATE` quarantine.
2.  **Duplicate Entries**
    *   *Detection*: Rows with the same Date, Description, Payer, and Amount.
    *   *Policy*: Flag as `DUPLICATE` quarantine. Meera must approve the deletion of the duplicate.
3.  **Settlement Logged as Expense**
    *   *Detection*: Description contains "paid back", "settled", or amount matches a known debt exactly.
    *   *Policy*: Auto-suggest changing `type` from `EXPENSE` to `SETTLEMENT`.
4.  **Currency Mismatch (USD vs INR)**
    *   *Detection*: Currency column is USD or description indicates USD but amount is suspiciously low (e.g., 50 for a dinner).
    *   *Policy*: Apply the trip's USD to INR exchange rate (e.g., 1 USD = 83 INR) and flag for review.
5.  **Ghost Member Splits (Sam/March)**
    *   *Detection*: Expense split type is `EQUAL`, but the date falls outside a member's `joinedAt`/`leftAt` range.
    *   *Policy*: Exclude the inactive member from the `EQUAL` calculation and divide among active members only.
6.  **Conflicting Logs (Rohan vs Aisha Dinner)**
    *   *Detection*: Same date, similar description, different payers/amounts.
    *   *Policy*: Flag as `CONFLICT` quarantine. Users must select which row is the source of truth.
7.  **Negative Amounts**
    *   *Detection*: Amount < 0.
    *   *Policy*: Treat as a "Refund". It reduces the total group expenditure and credits the payer's balance.
8.  **Missing Split Type**
    *   *Detection*: Empty SplitType field.
    *   *Policy*: Default to `EQUAL` but flag for review.
9.  **Missing Payer**
    *   *Detection*: Empty Payer field.
    *   *Policy*: Flag as `MISSING_PAYER` quarantine. Cannot import without knowing who paid.
10. **Moved-Out Member Splits (Meera/May)**
    *   *Detection*: Expense includes Meera after her `leftAt` date.
    *   *Policy*: Same as Ghost Member Splits; exclude Meera from the burden.
11. **Text in Amount Field**
    *   *Detection*: "Rs. 20000" instead of "20000".
    *   *Policy*: Strip non-numeric characters automatically.
12. **Case/Whitespace in Names**
    *   *Detection*: " aisha " vs "Aisha".
    *   *Policy*: Auto-trim and title-case all names to map them to the correct `User` record.
