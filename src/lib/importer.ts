import fs from 'fs';
import { PrismaClient } from '@prisma/client';
// Note: We would normally use a csv-parser library, but for this exercise we can split by newline.
// Or install `csv-parse`.

export async function parseExpensesExport(filePath: string) {
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const lines = fileContent.split('\n').filter(line => line.trim().length > 0);
  const headers = lines[0].split(',');
  
  const anomalies = [];
  const cleanData = [];

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(',');
    // Mapping: Date,Description,Payer,SplitType,Amount,Currency,SplitDetails
    const dateStr = row[0];
    const desc = row[1];
    const payerStr = row[2];
    const splitTypeStr = row[3];
    const amountStr = row[4];
    const currencyStr = row[5];
    const splitDetails = row[6] || '';

    // Anomaly 11: Text in amount field
    let amount = parseFloat(amountStr.replace(/[^0-9.-]+/g,""));
    if (isNaN(amount)) {
       anomalies.push({ row: i+1, type: 'INVALID_AMOUNT', message: `Cannot parse amount: ${amountStr}` });
       continue;
    }

    // Anomaly 7: Negative amounts
    let isRefund = false;
    if (amount < 0) {
       isRefund = true;
       // We can handle refunds as positive credits, but flag it
       anomalies.push({ row: i+1, type: 'NEGATIVE_AMOUNT_TREATED_AS_REFUND', message: `Negative amount ${amount} logged as refund.` });
    }

    // Anomaly 9: Missing payer
    if (!payerStr || payerStr.trim() === '') {
       anomalies.push({ row: i+1, type: 'MISSING_PAYER', message: `No payer specified for ${desc}` });
       continue;
    }
    
    // Anomaly 12: Case and whitespace
    const payerName = payerStr.trim().charAt(0).toUpperCase() + payerStr.trim().slice(1).toLowerCase();

    // Anomaly 4: Currency mismatch
    let finalAmountINR = amount;
    if (currencyStr && currencyStr.toUpperCase() === 'USD') {
        finalAmountINR = amount * 83.0; // Fixed exchange rate for the trip
        anomalies.push({ row: i+1, type: 'CURRENCY_CONVERSION', message: `Converted ${amount} USD to ${finalAmountINR} INR.` });
    } else if (!currencyStr && (desc.toLowerCase().includes('trip') || amount < 100)) {
        // Suspected USD missing currency
        anomalies.push({ row: i+1, type: 'SUSPECTED_USD', message: `Suspiciously low amount or trip description. Assuming USD.` });
        finalAmountINR = amount * 83.0;
    }

    // Push to parsed data
    cleanData.push({
       date: dateStr,
       description: desc,
       payer: payerName,
       amountINR: finalAmountINR,
       originalAmount: amount,
       originalCurrency: currencyStr || 'INR',
       splitType: splitTypeStr || 'EQUAL',
       isRefund
    });
  }

  // Anomaly 2: Deduplication pass
  const uniqueData = [];
  const seen = new Set();
  for (const item of cleanData) {
    const key = `${item.date}-${item.description}-${item.payer}-${item.amountINR}`;
    if (seen.has(key)) {
       anomalies.push({ type: 'DUPLICATE_ENTRY', message: `Duplicate found for ${item.description} by ${item.payer}` });
    } else {
       seen.add(key);
       uniqueData.push(item);
    }
  }

  return { uniqueData, anomalies };
}
