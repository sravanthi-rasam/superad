import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function debug() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'Srav@2005',
        database: 'superadmin'
    });

    try {
        const [rows] = await connection.execute('SELECT organizationId, name, tenantId FROM organizations');
        console.log('Organizations in DB:');
        console.log(JSON.stringify(rows, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        await connection.end();
    }
}
debug();
