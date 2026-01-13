import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function listDbs() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'Srav@2005'
    });
    const [rows] = await connection.execute('SHOW DATABASES');
    console.log(JSON.stringify(rows, null, 2));
    await connection.end();
}
listDbs();
