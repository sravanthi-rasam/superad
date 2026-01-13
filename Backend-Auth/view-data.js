
import mysql from 'mysql2/promise';

async function viewData() {
    const configs = [
        { name: 'Docker MySQL (Port 3307)', port: 3307, password: 'root' },
        { name: 'Local MySQL (Port 3306)', port: 3306, password: 'root' },
        { name: 'Local MySQL (Port 3306, No Pass)', port: 3306, password: '' },
        { name: 'Local MySQL (Port 3306, "password")', port: 3306, password: 'password' }
    ];

    console.log('🔍 Searching for database and fetching data...\n');

    for (const config of configs) {
        try {
            const connection = await mysql.createConnection({
                host: 'localhost',
                port: config.port,
                user: 'root',
                password: config.password,
                database: 'AuthDb' // Trying the default DB name
            });

            console.log(`✅ CONNECTED to ${config.name}`);
            console.log('---------------------------------------------------');

            // Fetch Users
            try {
                const [users] = await connection.execute('SELECT * FROM users');
                console.log(`\n📂 TABLE: users (${users.length} records)`);
                if (users.length > 0) {
                    console.table(users.map(u => ({
                        id: u.id.substring(0, 8) + '...',
                        email: u.email,
                        name: u.name,
                        status: u.status
                    })));
                } else {
                    console.log('(Table is empty)');
                }
            } catch (err) {
                console.log(`❌ Could not read 'users' table: ${err.message}`);
            }

            // Fetch Organizations (if applicable)
            try {
                const [orgs] = await connection.execute('SELECT * FROM organizations');
                console.log(`\n📂 TABLE: organizations (${orgs.length} records)`);
                if (orgs.length > 0) {
                    console.table(orgs.map(o => ({
                        id: o.id.substring(0, 8) + '...',
                        name: o.name,
                        tenantId: o.tenantId
                    })));
                } else {
                    console.log('(Table is empty)');
                }
            } catch (err) {
                // Ignore if table doesn't exist
            }

            await connection.end();
            return; // Stop after first successful connection
        } catch (error) {
            // Continue to next config
        }
    }

    console.log('❌ Could not connect to any database instance.');
}

viewData();
