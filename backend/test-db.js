require('dotenv').config();
const mysql = require('mysql2');

console.log('Testing database connection...');
console.log('Database:', process.env.DB_NAME);
console.log('Host:', process.env.DB_HOST);

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: 1
});

// Test connection
pool.query('SELECT 1 + 1 AS solution', (err, results) => {
    if (err) {
        console.error('❌ Database connection failed!');
        console.error('Error:', err.message);
    } else {
        console.log('✅ Database connected successfully!');
        console.log('Test query result:', results[0].solution);
    }
    pool.end();
});