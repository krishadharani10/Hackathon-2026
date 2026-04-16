const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });
const User = require('../models/User');

async function linkCard() {
  await mongoose.connect(process.env.MONGO_URI);
  
  // Find any existing passenger
  let user = await User.findOne({ role: 'passenger' });
  
  if (!user) {
    // create dummy passenger if database is totally empty
    user = await User.create({ name: 'Demo Passenger', mobile: '9000000000', walletBalance: 500, role: 'passenger' });
    console.log('Created new Demo Passenger');
  } else {
    // Give them Rs 500 to ensure fare deduction works later
    user.walletBalance = 500;
  }
  
  user.cardUID = '03AB38F6';
  await user.save();
  
  console.log(`✅ SUCCESS! Linked physical RFID card [03AB38F6] to User: ${user.name}`);
  console.log(`💰 Their wallet balance is now ₹${user.walletBalance}`);
  
  process.exit(0);
}

linkCard();
