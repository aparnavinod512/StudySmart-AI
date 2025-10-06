import 'dotenv/config';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../models/User.js';
import { MONGODB_URI } from '../config/database.js';

/**
 * Script to create an admin user
 * Usage: node src/scripts/createAdmin.js
 */

async function createAdminUser() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@example.com' });

    if (existingAdmin) {
      console.log('❌ Admin user already exists with email: admin@example.com');
      console.log('User details:');
      console.log('  - User ID:', existingAdmin.userId);
      console.log('  - Name:', existingAdmin.name);
      console.log('  - Email:', existingAdmin.email);
      console.log('  - Role:', existingAdmin.role);
      process.exit(0);
    }

    // Create admin user
    const userId = uuidv4();
    const adminUser = new User({
      userId,
      email: 'admin@example.com',
      password: 'admin123', // Will be hashed automatically by the pre-save hook
      name: 'Admin User',
      role: 'admin',
      isActive: true
    });

    await adminUser.save();

    console.log('✅ Admin user created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('  Email:', 'admin@example.com');
    console.log('  Password:', 'admin123');
    console.log('  Role:', 'admin');
    console.log('\n⚠️  IMPORTANT: Change the password after first login using PUT /auth/password');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
}

createAdminUser();
