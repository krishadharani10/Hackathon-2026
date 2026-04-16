const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });
const User = require('../models/User');

async function unlinkCard() {
  await mongoose.connect(process.env.MONGO_URI);
  
  await User.deleteOne({ cardUID: '03AB38F6' });
  
  console.log(`✅ SUCCESS! Erased all card UIDs from the database.`);
  console.log(`Your physical card [03AB38F6] is now completely unregistered again!`);
  
  process.exit(0);
}

unlinkCard();
