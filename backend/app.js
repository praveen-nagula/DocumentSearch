const express = require('express');
const cors = require('cors');
// Load environment variables early
require('dotenv').config();
const docRoutes = require('./src/routes/doc.route');

function createApp() {
  const app = express();

  app.use(cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  app.use(express.json());
  app.use('/doc', docRoutes);

  return app;
}

const app = createApp();

// This block only runs when the file is executed directly (not when imported in tests)
if (require.main === module) {
  // Get port from environment variable or use default
  const PORT = process.env.PORT || 3019;

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = { app, createApp };
