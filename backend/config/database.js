const { Sequelize } = require('sequelize');
require('dotenv').config();

let sequelize;

if (process.env.NODE_ENV === 'production') {
  // Production configuration
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    protocol: 'postgres',
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    },
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });
} else {
  // Development configuration
  sequelize = new Sequelize(
    process.env.DB_NAME || 'galaxyitt_cms',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || 'postgres',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      logging: false,
      pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
}

// Test the database connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('? Database connection established successfully.');
    
    // Sync models (for development only)
    if (process.env.NODE_ENV === 'development') {
      await sequelize.sync({ force: false });
      console.log('? Database synced successfully.');
    }
    
  } catch (error) {
    console.error('? Unable to connect to the database:', error);
    process.exit(1);
  }
};

// Export sequelize instance and test function
module.exports = {
  sequelize,
  testConnection,
  Op: Sequelize.Op,
  Sequelize
};
