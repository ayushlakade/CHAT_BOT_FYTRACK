const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const color = require('colors')
const cors = require('cors');


const chatRouter = require('./routes/chatRoutes');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/chat_bot_database';

(async function startServer() {
  try {
    await mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected to MongoDB successfully'.bgGreen);
  } catch (err) {
    console.error('MongoDB connection error:'.bgRed, err);
    process.exit(1);
  }

  const app = express();
  app.use(cors());
  app.use(bodyParser.json());
  

  app.use('/api/chat', chatRouter);

  app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });
  

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`.bgBrightBlue));
})();


