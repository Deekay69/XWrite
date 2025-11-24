const redis = require('redis');

// Redis client configuration
const redisClient = redis.createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    socket: {
        reconnectStrategy: (retries) => {
            if (retries > 10) {
                return new Error('Too many retries');
            }
            return Math.min(retries * 50, 500);
        }
    }
});

// Redis event handlers
redisClient.on('connect', () => {
    console.log('🔌 Redis client connected');
});

redisClient.on('ready', () => {
    console.log('✅ Redis client ready');
});

redisClient.on('error', (err) => {
    console.error('❌ Redis client error:', err);
});

redisClient.on('reconnecting', () => {
    console.log('🔄 Redis client reconnecting...');
});

// Connect to Redis
const connectRedis = async () => {
    try {
        await redisClient.connect();
        console.log('✅ Redis connection established successfully.');
    } catch (error) {
        console.error('❌ Failed to connect to Redis:', error);
        throw error;
    }
};

// Test Redis connection
const testConnection = async () => {
    try {
        await redisClient.ping();
        console.log('✅ Redis connection test successful.');
    } catch (error) {
        console.error('❌ Redis connection test failed:', error);
        throw error;
    }
};

// Utility functions for Redis operations
const redisUtils = {
    // Set key with expiration
    setWithExpiry: async (key, value, expiryInSeconds = 3600) => {
        try {
            return await redisClient.setEx(key, expiryInSeconds, JSON.stringify(value));
        } catch (error) {
            console.error('❌ Redis set with expiry error:', error);
            throw error;
        }
    },
    
    // Get key
    get: async (key) => {
        try {
            const result = await redisClient.get(key);
            return result ? JSON.parse(result) : null;
        } catch (error) {
            console.error('❌ Redis get error:', error);
            throw error;
        }
    },
    
    // Delete key
    del: async (key) => {
        try {
            return await redisClient.del(key);
        } catch (error) {
            console.error('❌ Redis delete error:', error);
            throw error;
        }
    },
    
    // Check if key exists
    exists: async (key) => {
        try {
            return await redisClient.exists(key);
        } catch (error) {
            console.error('❌ Redis exists error:', error);
            throw error;
        }
    },
    
    // Increment counter
    incr: async (key) => {
        try {
            return await redisClient.incr(key);
        } catch (error) {
            console.error('❌ Redis increment error:', error);
            throw error;
        }
    },
    
    // Decrement counter
    decr: async (key) => {
        try {
            return await redisClient.decr(key);
        } catch (error) {
            console.error('❌ Redis decrement error:', error);
            throw error;
        }
    },
    
    // Set hash field
    hSet: async (key, field, value) => {
        try {
            return await redisClient.hSet(key, field, JSON.stringify(value));
        } catch (error) {
            console.error('❌ Redis hash set error:', error);
            throw error;
        }
    },
    
    // Get hash field
    hGet: async (key, field) => {
        try {
            const result = await redisClient.hGet(key, field);
            return result ? JSON.parse(result) : null;
        } catch (error) {
            console.error('❌ Redis hash get error:', error);
            throw error;
        }
    },
    
    // Get all hash fields
    hGetAll: async (key) => {
        try {
            const result = await redisClient.hGetAll(key);
            const parsed = {};
            for (const [field, value] of Object.entries(result)) {
                parsed[field] = JSON.parse(value);
            }
            return parsed;
        } catch (error) {
            console.error('❌ Redis hash get all error:', error);
            throw error;
        }
    },
    
    // Add to list
    lPush: async (key, value) => {
        try {
            return await redisClient.lPush(key, JSON.stringify(value));
        } catch (error) {
            console.error('❌ Redis list push error:', error);
            throw error;
        }
    },
    
    // Get from list
    lRange: async (key, start, stop) => {
        try {
            const result = await redisClient.lRange(key, start, stop);
            return result.map(item => JSON.parse(item));
        } catch (error) {
            console.error('❌ Redis list range error:', error);
            throw error;
        }
    },
    
    // Add to sorted set
    zAdd: async (key, score, member) => {
        try {
            return await redisClient.zAdd(key, { score, value: JSON.stringify(member) });
        } catch (error) {
            console.error('❌ Redis sorted set add error:', error);
            throw error;
        }
    },
    
    // Get from sorted set
    zRange: async (key, start, stop) => {
        try {
            const result = await redisClient.zRange(key, start, stop);
            return result.map(item => JSON.parse(item));
        } catch (error) {
            console.error('❌ Redis sorted set range error:', error);
            throw error;
        }
    },
    
    // Set expiration on key
    expire: async (key, seconds) => {
        try {
            return await redisClient.expire(key, seconds);
        } catch (error) {
            console.error('❌ Redis expire error:', error);
            throw error;
        }
    },
    
    // Get time to live
    ttl: async (key) => {
        try {
            return await redisClient.ttl(key);
        } catch (error) {
            console.error('❌ Redis TTL error:', error);
            throw error;
        }
    }
};

module.exports = {
    redisClient,
    connectRedis,
    testConnection,
    ...redisUtils
};