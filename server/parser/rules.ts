/**
 * Rule-based fallback parser for Hindi/Hinglish voice ledger transcripts.
 */

interface ParseResult {
  intent: 'add_credit' | 'add_payment' | 'query_balance' | 'query_all' | 'unknown';
  customer: string | null;
  amount: number | null;
  confidence: number;
}

export function parseTranscriptRules(transcript: string): ParseResult {
  const text = transcript.toLowerCase().trim();

  // 1. Check query_all
  if (
    text.includes('sabka') ||
    text.includes('kis kis') ||
    text.includes('sab ka hisaab') ||
    text.includes('kiska kiska') ||
    text.includes('total baaki')
  ) {
    return {
      intent: 'query_all',
      customer: null,
      amount: null,
      confidence: 0.9,
    };
  }

  // 2. Check query_balance
  if (
    text.includes('kitna baaki') ||
    text.includes('kitna dena') ||
    text.includes('balance') ||
    text.includes('hisaab')
  ) {
    const customer = extractCustomer(text, ['kitna', 'baaki', 'dena', 'hai', 'balance', 'hisaab', 'ka']);
    return {
      intent: 'query_balance',
      customer,
      amount: null,
      confidence: customer ? 0.95 : 0.6,
    };
  }

  // 3. Check add_payment (diye, wapas, jama, chuka)
  if (
    text.includes('diye') ||
    text.includes('de diye') ||
    text.includes('wapas') ||
    text.includes('jama') ||
    text.includes('chuka') ||
    text.includes('mil gaye')
  ) {
    const amount = extractAmount(text);
    const customer = extractCustomer(text, ['ne', 'ko', 'diye', 'de', 'wapas', 'kiye', 'jama', 'kiya', 'chuka', 'rupaye', 'rs', 'rupiya']);
    const confidence = customer && amount !== null ? 0.95 : (customer || amount !== null ? 0.75 : 0.4);
    return {
      intent: 'add_payment',
      customer,
      amount,
      confidence,
    };
  }

  // 4. Check add_credit (udhaar, le gaya, saaman liya)
  if (
    text.includes('udhaar') ||
    text.includes('le gaya') ||
    text.includes('saaman') ||
    text.includes('diya') ||
    text.includes('liya')
  ) {
    const amount = extractAmount(text);
    const customer = extractCustomer(text, ['ko', 'ne', 'udhaar', 'diya', 'le', 'gaya', 'saaman', 'liya', 'rupaye', 'rs', 'rupiya']);
    const confidence = customer && amount !== null ? 0.97 : (customer || amount !== null ? 0.8 : 0.5);
    return {
      intent: 'add_credit',
      customer,
      amount,
      confidence,
    };
  }

  // Default / Unknown
  const amount = extractAmount(text);
  const customer = extractCustomer(text, []);
  if (customer && amount !== null) {
    return {
      intent: 'add_credit',
      customer,
      amount,
      confidence: 0.65,
    };
  }

  return {
    intent: 'unknown',
    customer: null,
    amount: null,
    confidence: 0.9,
  };
}

function extractAmount(text: string): number | null {
  // Check explicit digits
  const digitMatch = text.match(/\b(\d+)\b/);
  if (digitMatch) {
    return parseInt(digitMatch[1], 10);
  }

  // Word mappings
  if (text.includes('dedh sau') || text.includes('dedh so')) return 150;
  if (text.includes('dhai sau') || text.includes('dhai so')) return 250;
  if (text.includes('sawa sau') || text.includes('sawa so')) return 125;
  if (text.includes('paanch sau') || text.includes('panch sau') || text.includes('paanch so')) return 500;
  if (text.includes('do sau') || text.includes('do so')) return 200;
  if (text.includes('teen sau') || text.includes('teen so')) return 300;
  if (text.includes('chaar sau') || text.includes('char so')) return 400;
  if (text.includes('ek sau') || text.includes('so rupaye')) return 100;
  if (text.includes('do hazaar') || text.includes('do hazar')) return 2000;
  if (text.includes('ek hazaar') || text.includes('ek hazar') || text.includes('hazaar')) return 1000;
  if (text.includes('pachaas') || text.includes('pachas')) return 50;
  if (text.includes('tees')) return 30;
  if (text.includes('bees')) return 20;

  return null;
}

function extractCustomer(text: string, stopWords: string[]): string | null {
  // Remove common numbers and currency words
  let cleaned = text
    .replace(/\b(\d+)\b/g, '')
    .replace(/rupaye|rs|rupiya|hazaar|hazar|sau|so|paanch|do|ek|teen|chaar|pachaas|diye|liya|diya|udhaar|baaki|dena|hai|kiska|sabka|hisaab/g, '');

  for (const sw of stopWords) {
    const regex = new RegExp(`\\b${sw}\\b`, 'g');
    cleaned = cleaned.replace(regex, '');
  }

  const words = cleaned.trim().split(/\s+/).filter(w => w.length > 0);
  if (words.length === 0) return null;

  // Take the first meaningful word or two as the customer name
  const rawName = words[0];
  return rawName.charAt(0).toUpperCase() + rawName.slice(1);
}
