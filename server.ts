/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { parseTranscript } from './server/parser/llm';
import { 
  getCustomers, 
  getCustomerDetails, 
  findOrCreateCustomer, 
  addEntry, 
  undoLastEntry, 
  getSummary,
  getSettings,
  updateSettings,
  getAllEntriesForExport
} from './server/db';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = process.env.PORT || 3000;

  // API Routes
  app.post('/api/parse', async (req, res) => {
    try {
      const { transcript } = req.body;
      if (!transcript || typeof transcript !== 'string') {
        return res.status(400).json({ error: 'Transcript string is required' });
      }
      const result = await parseTranscript(transcript);
      res.json(result);
    } catch (err: any) {
      console.error('Error parsing transcript:', err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  app.get('/api/customers', (req, res) => {
    try {
      const customers = getCustomers();
      res.json(customers);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/customers/:id', (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const details = getCustomerDetails(id);
      if (!details) {
        return res.status(404).json({ error: 'Customer not found' });
      }
      res.json(details);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/entries', (req, res) => {
    try {
      const { customer, amount, type, transcript } = req.body;
      if (!customer || amount === undefined || !['credit', 'payment'].includes(type)) {
        return res.status(400).json({ error: 'Invalid entry parameters' });
      }

      const customerId = findOrCreateCustomer(customer);
      const entryId = addEntry(customerId, Number(amount), type, transcript || '');
      const summary = getSummary();
      const customers = getCustomers();

      res.json({ success: true, entryId, summary, customers });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/entries/undo', (req, res) => {
    try {
      const undone = undoLastEntry();
      if (!undone) {
        return res.status(400).json({ error: 'No entries to undo' });
      }
      const summary = getSummary();
      const customers = getCustomers();
      res.json({ success: true, undone, summary, customers });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/summary', (req, res) => {
    try {
      const summary = getSummary();
      res.json(summary);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Settings API
  app.get('/api/settings', (req, res) => {
    try {
      const settings = getSettings();
      res.json(settings);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/settings', (req, res) => {
    try {
      const updated = updateSettings(req.body);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // CSV Export API
  app.get('/api/export/csv', (req, res) => {
    try {
      const entries = getAllEntriesForExport() as any[];
      let csv = 'ID,Customer Name,Amount (Rs),Type,Transcript,Date\n';
      for (const e of entries) {
        csv += `"${e.id}","${e.customer_name}","${e.amount}","${e.type}","${(e.transcript || '').replace(/"/g, '""')}","${e.created_at}"\n`;
      }
      res.header('Content-Type', 'text/csv');
      res.attachment('voice_khata_ledger.csv');
      res.send(csv);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Voice Khata server running on port ${PORT}`);
  });
}

startServer();
