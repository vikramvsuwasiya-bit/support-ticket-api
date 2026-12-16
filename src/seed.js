require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDatabase } = require('./config/database');
const User = require('./models/User');
const Ticket = require('./models/Ticket');

async function upsertUser({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 12);
  return User.findOneAndUpdate(
    { email },
    { name, email, passwordHash, role },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

async function seed() {
  await connectDatabase();
  const admin = await upsertUser({
    name: 'Support Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@HB.com',
    password: process.env.SEED_ADMIN_PASSWORD || 'AdminHB123',
    role: 'admin'
  });
  const alice = await upsertUser({ name: 'Vikram Customer', email: 'vikram@hb.com', password: 'Userhb123', role: 'user' });
  const bob = await upsertUser({ name: 'Sahil Customer', email: 'sahil@hb.com', password: 'Userhb123', role: 'user' });
  await Ticket.findOneAndUpdate(
    { ownerId: alice._id, title: 'Cannot reset password' },
    { ownerId: alice._id, title: 'Cannot reset password', description: 'The password reset email does not arrive.' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`Seeded users including admin ${admin.email}`);
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seeding failed:', error.message);
  mongoose.disconnect();
  process.exit(1);
});
