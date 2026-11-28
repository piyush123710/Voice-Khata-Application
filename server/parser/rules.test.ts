import { parseTranscriptRules } from './rules';
import assert from 'assert';

console.log('Running rule-based parser tests...');

const testCases = [
  {
    input: "Ramesh ko 500 rupaye ka udhaar diya",
    expected: { intent: "add_credit", customer: "Ramesh", amount: 500 }
  },
  {
    input: "Sita ne do sau rupaye diye",
    expected: { intent: "add_payment", customer: "Sita", amount: 200 }
  },
  {
    input: "Ramesh ka kitna baaki hai",
    expected: { intent: "query_balance", customer: "Ramesh", amount: null }
  },
  {
    input: "Sabka hisaab batao",
    expected: { intent: "query_all", customer: null, amount: null }
  },
  {
    input: "aaj mausam kaisa hai",
    expected: { intent: "unknown", customer: null, amount: null }
  }
];

let passed = 0;
for (const tc of testCases) {
  const result = parseTranscriptRules(tc.input);
  try {
    assert.strictEqual(result.intent, tc.expected.intent);
    if (tc.expected.customer !== undefined) {
      assert.strictEqual(result.customer, tc.expected.customer);
    }
    if (tc.expected.amount !== undefined) {
      assert.strictEqual(result.amount, tc.expected.amount);
    }
    console.log(`✓ Passed: "${tc.input}"`);
    passed++;
  } catch (err) {
    console.error(`✗ Failed: "${tc.input}"`, err);
    console.error('Got:', result);
  }
}

console.log(`\nTests completed: ${passed}/${testCases.length} passed.`);
if (passed < testCases.length) {
  process.exit(1);
}
