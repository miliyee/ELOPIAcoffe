// Create Admin User in MongoDB
require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://ELOPIA:zeryehun102030@cluster0.ty0i0cb.mongodb.net/elopia-coffee?retryWrites=true&w=majority&appName=Cluster0';

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  role: { type: String, enum: ['admin', 'waiter', 'kitchen', 'finance', 'cashier'], default: 'waiter' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

const createAdminUser = async () => {
  try {
    console.log('🔌 Connecting to MongoDB Atlas...');
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ Connected to MongoDB Atlas');

    // Check if admin exists
    const existingAdmin = await User.findOne({ username: 'admin' });
    
    if (existingAdmin) {
      console.log('✅ Admin user already exists');
      console.log('📋 Admin details:');
      console.log('   Username:', existingAdmin.username);
      console.log('   Password: admin');
      console.log('   Role:', existingAdmin.role);
      console.log('   Status:', existingAdmin.status);
    } else {
      console.log('🔧 Creating admin user...');
      
      const adminUser = new User({
        username: 'admin',
        password: 'admin',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin',
        status: 'active'
      });

      await adminUser.save();
      console.log('✅ Admin user created successfully!');
      console.log('📋 Login credentials:');
      console.log('   Username: admin');
      console.log('   Password: admin');
    }

    // Also create waiter users if they don't exist
    const waiter1 = await User.findOne({ username: 'waiter1' });
    if (!waiter1) {
      await User.create({
        username: 'waiter1',
        password: 'waiter1',
        firstName: 'John',
        lastName: 'Smith',
        role: 'waiter',
        status: 'active'
      });
      console.log('✅ Waiter1 user created');
    }

    const waiter2 = await User.findOne({ username: 'waiter2' });
    if (!waiter2) {
      await User.create({
        username: 'waiter2',
        password: 'waiter2',
        firstName: 'Sarah',
        lastName: 'Johnson',
        role: 'waiter',
        status: 'active'
      });
      console.log('✅ Waiter2 user created');
    }

    console.log('');
    console.log('🎉 All default users are ready!');
    console.log('');
    console.log('You can now login at: https://elopiacoffe.onrender.com');
    console.log('Username: admin');
    console.log('Password: admin');

  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error('Full error:', err);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 MongoDB connection closed');
    process.exit(0);
  }
};

createAdminUser();
