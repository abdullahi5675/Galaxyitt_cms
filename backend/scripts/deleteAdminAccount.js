const readline = require('readline');
const { sequelize } = require('../config/database');
const User = require('../models/User');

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

const deleteAdminAccount = async () => {
  try {
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║        GALAXY ITT SYSTEM ADMIN ACCOUNT DELETION         ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    // Sync database
    console.log('🔄 Syncing database...');
    await sequelize.sync({ force: false });
    console.log('✅ Database synced\n');

    // Get all admin accounts
    const Role = require('../models/Role');
    const adminRole = await Role.findOne({ where: { name: 'Admin' } });

    if (!adminRole) {
      console.log('⚠️  No Admin role found in database.');
      process.exit(0);
    }

    const adminUsers = await User.findAll({ 
      where: { role_id: adminRole.id } 
    });

    if (adminUsers.length === 0) {
      console.log('⚠️  No admin accounts found in database.');
      process.exit(0);
    }

    console.log('📋 Available Admin Accounts:\n');
    adminUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.email} (ID: ${user.id})`);
    });
    console.log();

    if (adminUsers.length === 1) {
      const confirm = await question(
        `⚠️  Delete admin account "${adminUsers[0].email}"? (yes/no): `
      );

      if (confirm.toLowerCase() === 'yes' || confirm.toLowerCase() === 'y') {
        await User.destroy({ where: { id: adminUsers[0].id } });
        console.log(`\n✅ Admin account "${adminUsers[0].email}" deleted successfully!\n`);
      } else {
        console.log('\n❌ Deletion cancelled.\n');
      }
    } else {
      const selection = await question(
        'Enter the number of the account to delete (or "all" to delete all): '
      );

      if (selection.toLowerCase() === 'all') {
        const confirm = await question(
          `⚠️  This will delete ${adminUsers.length} admin accounts. Continue? (yes/no): `
        );

        if (confirm.toLowerCase() === 'yes' || confirm.toLowerCase() === 'y') {
          for (const user of adminUsers) {
            await User.destroy({ where: { id: user.id } });
            console.log(`   ✅ Deleted: ${user.email}`);
          }
          console.log(`\n✅ All ${adminUsers.length} admin accounts deleted successfully!\n`);
        } else {
          console.log('\n❌ Deletion cancelled.\n');
        }
      } else {
        const index = parseInt(selection) - 1;
        if (index >= 0 && index < adminUsers.length) {
          const userToDelete = adminUsers[index];
          const confirm = await question(
            `⚠️  Delete admin account "${userToDelete.email}"? (yes/no): `
          );

          if (confirm.toLowerCase() === 'yes' || confirm.toLowerCase() === 'y') {
            await User.destroy({ where: { id: userToDelete.id } });
            console.log(`\n✅ Admin account "${userToDelete.email}" deleted successfully!\n`);
          } else {
            console.log('\n❌ Deletion cancelled.\n');
          }
        } else {
          console.log('\n❌ Invalid selection.\n');
        }
      }
    }

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error deleting admin account:', error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
};

deleteAdminAccount();
