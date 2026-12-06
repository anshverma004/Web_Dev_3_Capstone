import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const database = mysql.createPool({
    host: process.env.DATABASE_HOST,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// A quick test to ensure it connects
database.getConnection()
    .then(connection => {
        console.log("✅ MySQL Database connected successfully!");
        connection.release();
    })
    .catch(err => {
        console.error("❌ MySQL Connection Failed:", err.message);
    });

export default database;