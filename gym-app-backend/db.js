const mysql = require('mysql2');

const db = mysql.createPool({
  host: 'dragon.kent.ac.uk',
  user: 'im667',
  password: process.env.DB_PASSWORD,
  database: 'im667',
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = db;
