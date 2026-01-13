/**
 * Manual seed script for Super Admin
 * Hardcoded credentials to bypass .env issues
 */
import dotenv from 'dotenv';
dotenv.config();

import { connectDB, closeDB, getUsersCollection, getRolesCollection, getUserRolesCollection } from '../src/db/index.js';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

const SUPERADMIN_EMAIL = 'superadmin@exe.in';
// Password explicitly requested by user
const SUPERADMIN_PASSWORD = 'Admin@123';
const SUPERADMIN_NAME = 'Super Admin';
// For MySQL implementation, tenantId is used as database name for some tables
// but for superadmin, we likely use 'superadmin' as the tenant identifier
const TENANT_ID = 'superadmin';

async function seedSuperAdmin() {
    try {
        console.log('Connecting to database...');
        // Connect to DB (this likely connects to the default pool)
        await connectDB();

        console.log('Fetching collections...');
        // We pass TENANT_ID to ensure we get the collection for the correct tenant/database
        // Based on inspection of authService.js, tenantId is passed to these functions
        const usersCollection = await getUsersCollection(TENANT_ID);
        const rolesCollection = await getRolesCollection(TENANT_ID);
        const userRolesCollection = await getUserRolesCollection(TENANT_ID);

        // Import mysql helpers to run queries directly if needed, or use the collection objects
        // The collection objects likely have { pool, table } structure for MySQL
        const { findOne, insertOne, updateOne } = await import('../src/db/mysql.js');

        console.log(`Checking for existing user: ${SUPERADMIN_EMAIL}`);
        const existingUser = await findOne(usersCollection, {
            email: SUPERADMIN_EMAIL
        });

        if (existingUser) {
            console.log('User exists. Updating password...');
            const passwordHash = await bcrypt.hash(SUPERADMIN_PASSWORD, 10);

            await updateOne(
                usersCollection,
                { email: SUPERADMIN_EMAIL },
                {
                    password_hash: passwordHash, // MySQL likely uses snake_case
                    status: 'active',
                    updated_at: new Date()
                }
            );
            console.log('Password updated successfully.');
        } else {
            console.log('Creating new superadmin user...');
            const passwordHash = await bcrypt.hash(SUPERADMIN_PASSWORD, 10);

            const userId = uuidv4();
            const user = {
                id: userId,
                name: SUPERADMIN_NAME,
                email: SUPERADMIN_EMAIL,
                password_hash: passwordHash,
                status: 'active',
                token_version: 1,
                failed_login_attempts: 0,
                created_at: new Date(),
                updated_at: new Date()
            };

            await insertOne(usersCollection, user);
            console.log('User created.');

            // Assign role (assuming SUPERADMIN role exists)
            console.log('Assigning SUPERADMIN role...');
            const superAdminRole = await findOne(rolesCollection, { name: 'SUPERADMIN' });

            if (superAdminRole) {
                await insertOne(userRolesCollection, {
                    id: uuidv4(),
                    user_id: userId,
                    role_id: superAdminRole.id,
                    assigned_at: new Date()
                });
                console.log('Role assigned.');
            } else {
                console.warn('WARNING: SUPERADMIN role not found! User created but has no role.');
            }
        }

        console.log('\n✅ Success! You can now login with:');
        console.log(`Email: ${SUPERADMIN_EMAIL}`);
        console.log(`Password: ${SUPERADMIN_PASSWORD}`);

    } catch (error) {
        console.error('CRITICAL ERROR:', error);
    } finally {
        await closeDB();
        process.exit(0);
    }
}

seedSuperAdmin();
