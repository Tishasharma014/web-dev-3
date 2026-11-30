require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const port = Number(process.env.PORT || 5000);
async function start() {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be set to a random value of at least 32 characters');
    await connectDB();
    app.listen(port, () => console.log(`CampusSwap API listening on http://localhost:${port}`));
  } catch (err) {
    console.error('Unable to start CampusSwap API:', err.message);
    process.exit(1);
  }
}
start();
