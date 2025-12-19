const bcrypt = require('bcryptjs');
const readline = require('readline');
const { sequelize } = require('../config/database');
const User = require('../models/User');
const Role = require('../models/Role');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (prompt) => {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer);
    });
  });
};

const createAdminAccount = async () => {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║          GALAXY ITT SYSTEM ADMIN CREATION               ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    // Sync database
    console.log('🔄 Syncing database...');
    await sequelize.sync({ force: false });
    console.log('✅ Database synced\n');

    // Get or create Admin role
    console.log('📋 Setting up Admin role...');
    let adminRole = await Role.findOne({ where: { name: 'Admin' } });
    if (!adminRole) {
      adminRole = await Role.create({
        name: 'Admin',
        permissions: JSON.stringify({
          manage_users: true,
          manage_services: true,
          view_all: true,
          configure_system: true,
          manage_departments: true,
          manage_roles: true
        })
      });
      console.log('✅ Admin role created\n');
    } else {
      console.log('✅ Admin role already exists\n');
    }

    // Collect user input
    console.log('📝 Please enter the following details:\n');

    const email = await question('Email address: ');
    
    // Validate email
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      console.log('\n❌ Error: An account with this email already exists!');
      process.exit(1);
    }

    const firstName = await question('First name: ');
    const lastName = await question('Last name: ');
    const phone = await question('Phone number: ');
    const password = await question('Password (min 8 characters): ');

    // Validate password
    if (password.length < 8) {
      console.log('\n❌ Error: Password must be at least 8 characters!');
      process.exit(1);
    }

    // Confirm details
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║              CONFIRM ADMIN DETAILS                      ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    console.log(`Email:        ${email}`);
    console.log(`Name:         ${firstName} ${lastName}`);
    console.log(`Phone:        ${phone}`);
    console.log(`Role:         System Admin\n`);

    const confirm = await question('Is this information correct? (yes/no): ');

    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('\n❌ Account creation cancelled.\n');
      process.exit(0);
    }

    // Hash password
    console.log('\n🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    console.log('👤 Creating admin account...');
    const adminUser = await User.create({
      email,
      password: hashedPassword,
      first_name: firstName,
      last_name: lastName,
      phone,
      role_id: adminRole.id,
      is_active: true,
      address: '',
      company_name: '',
      tax_id: ''
    });

    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║     ✨ SYSTEM ADMIN ACCOUNT CREATED SUCCESSFULLY! ✨    ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    console.log('📊 Account Details:');
    console.log(`   ID:        ${adminUser.id}`);
    console.log(`   Email:     ${adminUser.email}`);
    console.log(`   Name:      ${adminUser.first_name} ${adminUser.last_name}`);
    console.log(`   Role:      System Admin`);
    console.log(`   Status:    Active`);
    console.log(`   Created:   ${new Date().toLocaleString()}\n`);

    console.log('📝 Next Steps:');
    console.log(`   1. Start the frontend: npm start (in frontend folder)`);
    console.log(`   2. Go to http://localhost:3000/login`);
    console.log(`   3. Login with: ${email}`);
    console.log(`   4. Create department heads`);
    console.log(`   5. Create staff accounts`);
    console.log(`   6. Test the system\n`);

    console.log('⚠️  Remember: After testing, run "npm run delete-admin" to remove this account\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error creating admin account:', error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
};

createAdminAccount();
