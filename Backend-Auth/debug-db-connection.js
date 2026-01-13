
import mysql from 'mysql2/promise';
import fs from 'fs';

const commonPasswords = [
    '',            // No password
    'root',        // Common default
    'password',    // Common default
    '123456',      // Common default
    'admin',       // Common default
    '1234'         // Common default
];

async function testConnection() {
    const logStream = fs.createWriteStream('db_test_result.json', { flags: 'w' });

    function log(msg) {
        console.log(msg);
        logStream.write(msg + '\n');
    }

    log('Testing MySQL connection with common passwords...');

    let success = false;
    let workingPassword = null;

    for (const password of commonPasswords) {
        const maskedPass = password === '' ? '(empty)' : password;
        log(`Testing password: "${maskedPass}"`);

        try {
            const connection = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: password
            });

            log(`SUCCESS! Connected with password: "${maskedPass}"`);
            workingPassword = password;
            success = true;
            await connection.end();
            break;
        } catch (error) {
            if (error.code === 'ER_ACCESS_DENIED_ERROR') {
                log(`Access denied`);
            } else {
                log(`Error: ${error.message}`);
            }
        }
    }

    if (success) {
        logStream.write(JSON.stringify({ success: true, password: workingPassword }));
    } else {
        log('Could not connect with any common password.');
        logStream.write(JSON.stringify({ success: false }));
    }

    logStream.end();
}

testConnection();
