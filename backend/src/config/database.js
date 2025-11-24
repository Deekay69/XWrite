const { Sequelize } = require('sequelize');

// Database configuration
const sequelize = new Sequelize(
    process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/xwritepro',
    {
        dialect: 'postgres',
        protocol: 'postgres',
        dialectOptions: {
            ssl: process.env.NODE_ENV === 'production' ? {
                require: true,
                rejectUnauthorized: false
            } : false
        },
        logging: process.env.NODE_ENV === 'development' ? console.log : false,
        pool: {
            max: 20,
            min: 0,
            acquire: 30000,
            idle: 10000
        }
    }
);

// Test database connection
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connection established successfully.');
    } catch (error) {
        console.error('❌ Unable to connect to the database:', error);
        throw error;
    }
};

// Sync database models
const syncDatabase = async (options = {}) => {
    try {
        if (process.env.NODE_ENV === 'development') {
            await sequelize.sync(options);
            console.log('📊 Database models synchronized.');
        }
    } catch (error) {
        console.error('❌ Error synchronizing database models:', error);
        throw error;
    }
};

module.exports = {
    sequelize,
    testConnection,
    syncDatabase
};