// Ported from invoflow_desktop_app/server/localInvoiceParser.js (server-side only).
export interface OcrLineItem {
  description: string;
  amount: number | null;
  taxRate: number | null;
  unitPrice: number | null;
  quantity: number | null;
  unit: string | null;
}

export interface OcrInvoiceResult {
  vendorName: string | undefined;
  vendorTaxId: string | undefined;
  invoiceDate: string | undefined;
  invoiceTotal: number | undefined;
  subTotal: number | undefined;
  totalTax: number | undefined;
  invoiceId: string | undefined;
  dueDate?: string | undefined;
  items: OcrLineItem[];
}

/**
 * Local Bulgarian Invoice Parser
 * Extracts structured invoice data from raw Cyrillic/English text extracted locally.
 */

// Helper to normalize Bulgarian numeric strings to JS numbers
function parseNumber(str: string | undefined | null): number | null {
  if (!str) return null;
  // Clean all characters except digits, commas, dots, and minus
  let clean = str.replace(/[^\d.,-]/g, '').trim();
  if (!clean) return null;

  // Handle Bulgarian locale: comma as decimal separator, dots/spaces as thousands
  const lastComma = clean.lastIndexOf(',');
  const lastDot = clean.lastIndexOf('.');

  if (lastComma > lastDot) {
    // e.g. "1.234,56" or "1234,56"
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    // e.g. "1,234.56" or "1234.56"
    clean = clean.replace(/,/g, '');
  } else if (lastComma > -1) {
    // Only comma present, e.g. "120,50" -> "120.50"
    clean = clean.replace(',', '.');
  }

  const num = parseFloat(clean);
  return isNaN(num) ? null : num;
}

// Helper to parse dates into YYYY-MM-DD
function parseDate(str: string | undefined | null): string | null {
  if (!str) return null;
  
  // Clean trailing Bulgarian "г." or "г" (година) only at the end
  let clean = str.replace(/г\.?$/, '').trim();
  
  // DD.MM.YYYY or DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = clean.match(/(\d{1,2})[\.\-\/](\d{1,2})[\.\-\/](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }

  // YYYY-MM-DD
  const ymdMatch = clean.match(/(\d{4})[\.\-\/](\d{1,2})[\.\-\/](\d{1,2})/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  return null;
}

export function parseInvoiceText(text: string | null | undefined): OcrInvoiceResult {
  if (!text) {
    return {
      vendorName: undefined,
      vendorTaxId: undefined,
      invoiceDate: undefined,
      dueDate: undefined,
      invoiceTotal: undefined,
      subTotal: undefined,
      totalTax: undefined,
      invoiceId: undefined,
      items: []
    };
  }

  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  
  // 1. EXTRACT EIK / BULSTAT (Tax ID)
  // Bulgarian EIK is standardly 9 or 13 digits. VAT starts with BG followed by 9 digits.
  let vendorTaxId: string | null = null;
  const eikRegex = /(?:еик|булстат|идент\.?\s*№|bg)\s*:?\s*\b(bg)?(\d{9,13})\b/gi;
  let match: RegExpExecArray | null;
  while ((match = eikRegex.exec(text)) !== null) {
    vendorTaxId = match[2];
    break; // Take the first matched EIK which is typically the vendor's header
  }
  
  // Fallback: look for any isolated 9-digit number in the top lines (often EIK)
  if (!vendorTaxId) {
    const topLinesText = lines.slice(0, 15).join(' ');
    const anyEikMatch = topLinesText.match(/\b\d{9}\b/);
    if (anyEikMatch) {
      vendorTaxId = anyEikMatch[0];
    }
  }

  // 2. EXTRACT VENDOR NAME
  let vendorName: string | null = null;
  
  // Method A: Look for keywords like "наименование: <ИМЕ>", "фирма:", "доставчик:", "продавач:"
  const vendorKeywords = /(?:наименование|фирма|изпълнител|продавач|доставчик)\s*:\s*([A-ZА-Яa-zа-я0-9\s"'\-\.\/]+)/i;
  const kwMatch = text.match(vendorKeywords);
  if (kwMatch) {
    vendorName = kwMatch[1].trim();
  }

  // Method B Fallback: Match Bulgarian company suffixes: ООД, ЕООД, АД, ЕАД, ЕТ
  if (!vendorName) {
    const companySuffixRegex = /([A-ZА-Яa-zа-я0-9\s"'\-\.\/\\]+(?:ООД|ЕООД|АД|ЕАД|ЕТ|СД))\b/gi;
    const vendorMatch = text.match(companySuffixRegex);
    if (vendorMatch && vendorMatch.length > 0) {
      vendorName = vendorMatch[0].trim().replace(/\s+/g, ' ');
    }
  }

  if (vendorName) {
    vendorName = vendorName.split('\n')[0].trim();
  }

  // 3. EXTRACT INVOICE ID
  let invoiceId: string | null = null;
  // Bulgarian invoices have 10 digits number
  const invIdRegex = /(?:фактура|документ|№|invoice)\s*(?:номер|№|no|id)?\s*:?\s*\b(\d{6,10})\b/gi;
  const idMatch = invIdRegex.exec(text);
  if (idMatch) {
    invoiceId = idMatch[1];
  } else {
    // Fallback: Find any 10-digit number in the text
    const tenDigitMatch = text.match(/\b\d{10}\b/);
    if (tenDigitMatch) {
      invoiceId = tenDigitMatch[0];
    }
  }

  // 4. EXTRACT DATES
  let invoiceDate: string | null = null;
  let dueDate: string | null = null;

  // Find date patterns
  const dateRegex = /\b(\d{1,2}[\.\-\/]\d{1,2}[\.\-\/]\d{4}|\d{4}[\.\-\/]\d{1,2}[\.\-\/]\d{1,2})\b/g;
  const allDates: { date: string | null; index: number }[] = [];
  let dMatch: RegExpExecArray | null;
  while ((dMatch = dateRegex.exec(text)) !== null) {
    allDates.push({ date: parseDate(dMatch[1]), index: dMatch.index });
  }

  if (allDates.length > 0) {
    // Typically, the first date in the document is the Issue Date
    invoiceDate = allDates[0].date;

    // Search for keywords like "падеж", "плащане", "due" around remaining dates to identify due date
    const remainingDates = allDates.slice(1);
    for (const rd of remainingDates) {
      const windowStart = Math.max(0, rd.index - 50);
      const windowEnd = Math.min(text.length, rd.index + 50);
      const context = text.slice(windowStart, windowEnd).toLowerCase();
      if (context.includes('падеж') || context.includes('плащ') || context.includes('due') || context.includes('срок')) {
        dueDate = rd.date;
        break;
      }
    }
    
    // Fallback due date if only 2 dates found and dueDate still null
    if (!dueDate && remainingDates.length > 0) {
      dueDate = remainingDates[0].date;
    }
  }

  // 5. EXTRACT AMOUNTS
  let invoiceTotal: number | null = null;
  let subTotal: number | null = null;
  let totalTax: number | null = null;

  // Labeled search for total amount
  const totalKeywords = /(?:общо|всичко|крайна\s+сума|сума\s+за\s+плащане|total|плащане)\s*:?\s*([\d\s\.,\-]+)/gi;
  let totalMatches: number[] = [];
  let tMatch: RegExpExecArray | null;
  while ((tMatch = totalKeywords.exec(text)) !== null) {
    const val = parseNumber(tMatch[1]);
    if (val !== null) totalMatches.push(val);
  }
  if (totalMatches.length > 0) {
    invoiceTotal = Math.max(...totalMatches); // Take the largest total-labeled number
  }

  // Labeled search for subtotal
  const subTotalKeywords = /(?:данъчна\s+основа|дан\.основа|сума\s+без\s+ддс|без\s+ддс|subtotal|нето)\s*:?\s*([\d\s\.,\-]+)/gi;
  let subMatches: number[] = [];
  while ((tMatch = subTotalKeywords.exec(text)) !== null) {
    const val = parseNumber(tMatch[1]);
    if (val !== null) subMatches.push(val);
  }
  if (subMatches.length > 0) {
    subTotal = subMatches[0];
  }

  // Labeled search for VAT
  const vatKeywords = /(?:ддс|ддс\s*20%|ддс\s*9%|данък|vat)\s*:?\s*([\d\s\.,\-]+)/gi;
  let vatMatches: number[] = [];
  while ((tMatch = vatKeywords.exec(text)) !== null) {
    const val = parseNumber(tMatch[1]);
    if (val !== null) vatMatches.push(val);
  }
  if (vatMatches.length > 0) {
    totalTax = vatMatches[0];
  }

  // 6. FISCAL ARITHMETIC FALLBACK CALCULATIONS
  // Math check and cross-references (extremely standard for invoices)
  if (subTotal !== null && totalTax !== null && invoiceTotal === null) {
    invoiceTotal = parseFloat((subTotal + totalTax).toFixed(2));
  } else if (invoiceTotal !== null && subTotal !== null && totalTax === null) {
    totalTax = parseFloat((invoiceTotal - subTotal).toFixed(2));
  } else if (invoiceTotal !== null && totalTax !== null && subTotal === null) {
    subTotal = parseFloat((invoiceTotal - totalTax).toFixed(2));
  }

  // Fallback: If only invoiceTotal is extracted and standard 20% VAT applies
  if (invoiceTotal !== null && subTotal === null && totalTax === null) {
    subTotal = parseFloat((invoiceTotal / 1.2).toFixed(2));
    totalTax = parseFloat((invoiceTotal - subTotal).toFixed(2));
  }

  // 7. LINE ITEMS EXTRACTION (HEURISTICS)
  const items: OcrLineItem[] = [];
  
  // Search for typical invoice table lines:
  // e.g. "1. Услуга 1 бр. 100.00 100.00 20%"
  // We can look for lines that contain a description and then a sequence of numbers (quantity, price, amount)
  for (const line of lines) {
    // Avoid total lines
    if (line.toLowerCase().includes('общо') || line.toLowerCase().includes('всичко') || line.toLowerCase().includes('плащане')) {
      continue;
    }
    
    // Look for lines that end with numeric fields
    // Drop leading row numbering ("1.", "2)") so it is not mistaken for a quantity
    const words = line.replace(/^\d+\s*[.)\-]\s+/, '').split(/\s+/);
    if (words.length < 3) continue;
    if (!/[A-Za-zА-Яа-я]{3,}/.test(words.join(' '))) continue;

    // Find numeric indices at the end of the line
    const nums: { val: number; index: number }[] = [];
    for (let i = words.length - 1; i >= 0; i--) {
      const val = parseNumber(words[i]);
      if (val !== null && !isNaN(val)) {
        nums.unshift({ val, index: i });
      }
    }

    if (nums.length >= 2) {
      // Typically, quantity and unit price are present at the end
      // Let's build a line item
      const numIndices = new Set(nums.map(n => n.index));
      const unitRe = /^(кг|л|бр|г|гр|мл|оп|пак)\.?$/i;
      const descriptionWords = words.filter((w, idx) => !numIndices.has(idx) && isNaN(parseInt(w)) && !unitRe.test(w));
      const unitWord = words.find((w, idx) => !numIndices.has(idx) && unitRe.test(w));
      
      const description = descriptionWords.join(' ').replace(/^\d+[\.\-\)]\s*/, '').trim(); // Remove leading numbering
      if (description.length < 3) continue;

      let quantity: number | null = null;
      let unitPrice: number | null = null;
      let amount: number | null = null;
      let taxRate = 20; // Default VAT in Bulgaria

      if (nums.length === 2) {
        // Price and Amount
        unitPrice = nums[0].val;
        amount = nums[1].val;
        quantity = 1;
      } else if (nums.length >= 3) {
        // Quantity, Price, Amount
        quantity = nums[0].val;
        unitPrice = nums[1].val;
        amount = nums[2].val;
        
        // If 4 numbers, one could be tax rate (e.g. 20)
        if (nums.length >= 4) {
          const possibleVat = nums[nums.length - 1].val;
          if (possibleVat === 20 || possibleVat === 9 || possibleVat === 0) {
            taxRate = possibleVat;
          }
        }
      }

      // Check if this looks like a valid item
      if (amount !== null && amount > 0) {
        items.push({
          description,
          amount,
          taxRate,
          unitPrice: unitPrice ?? amount,
          quantity: quantity ?? 1,
          unit: unitWord ? unitWord.toLowerCase().replace(/\.$/, '') : line.toLowerCase().includes('бр') ? 'бр.' : line.toLowerCase().includes('кг') ? 'кг.' : 'услуга'
        });
      }
    }
  }

  // If no items extracted, make a single fallback item representing the entire invoice
  if (items.length === 0 && invoiceTotal !== null) {
    items.push({
      description: vendorName ? `Фактура от ${vendorName}` : 'Доставка на стоки / услуги',
      amount: subTotal ?? invoiceTotal,
      taxRate: totalTax && subTotal ? parseFloat(((totalTax / subTotal) * 100).toFixed(0)) : 20,
      unitPrice: subTotal ?? invoiceTotal,
      quantity: 1,
      unit: 'услуга'
    });
  }

  return {
    vendorName: vendorName || undefined,
    vendorTaxId: vendorTaxId || undefined,
    invoiceDate: invoiceDate || undefined,
    dueDate: dueDate || undefined,
    invoiceTotal: invoiceTotal || undefined,
    subTotal: subTotal || undefined,
    totalTax: totalTax || undefined,
    invoiceId: invoiceId || undefined,
    items
  };
}
