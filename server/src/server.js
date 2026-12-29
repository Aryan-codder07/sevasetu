// ============================================================
// SevaSetu Backend Entry Point (server.js)
// Ye file poore backend server ko start karti hai.
// ============================================================

// Step 1: server/.env file se saari secret values (MONGO_URI, JWT_SECRET, etc.) load karo
require('dotenv').config();

const http = require('http');
const app = require('./app'); // Express app (routes, middleware, CORS)
const connectDB = require('./config/db'); // MongoDB Atlas connection helper
const { initSocket } = require('./socket'); // Socket.io (real-time chat + live GPS)
const { startBookingTimeoutSweeper } = require('./utils/bookingTimeout'); // 5-min auto-cancel timer

// Server kis port par chalega (default: 5000)
const PORT = Number(process.env.PORT || 5000);

const startServer = async () => {
  try {
    // Step 2: Pehle MongoDB Atlas database se connect ho jao
    await connectDB();

    // Step 3: Express app ko HTTP server me wrap karo (Socket.io ke liye zaruri hai)
    const httpServer = http.createServer(app);

    // Step 4: Real-time chat, notifications aur live GPS tracking ON karo
    initSocket(httpServer);

    // Step 5: Har 30 second me check karo ki koi booking 5-min timer expire to nahi hui
    startBookingTimeoutSweeper();

    // Step 6: Server ko port 5000 par sunna start karwao
    httpServer.listen(PORT, () => {
      console.log(`SevaSetu Server running on http://localhost:${PORT}`);
      console.log(`Allowed client origin: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
    });

    // Agar kahin koi unexpected Promise error aaye to crash ki jagah log karo
    process.on('unhandledRejection', (err) => {
      console.error('Unhandled Promise Rejection:', err.message);
    });
  } catch (err) {
    console.error('Failed to start SevaSetu server:', err.message);
    process.exit(1);
  }
};

// Server start function call karo
startServer();
