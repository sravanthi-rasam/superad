/**
 * Diagnostic script to debug login issues
 * Usage: node scripts/debugLogin.js
 */
import dotenv from 'dotenv';
dotenv.config();

import { connectDB, closeDB, getUsersCollection } from '../src/db/index.js';
import bcrypt from 'bcrypt';

const TARGET_EMAIL = 'superadmin@exe.in';
const TARGET_PASSWORD = 'Admin@123';
const TENANT_ID = 'superadmin';

async function diagnose() {
    try {
        console.log('--- DIAGNOSTIC START ---');
        console.log(`Checking for user: ${TARGET_EMAIL}`);
        console.log(`Tenant/Database: ${TENANT_ID}`);

        await connectDB();

        const usersCollection = await getUsersCollection(TENANT_ID);
        const { findOne } = await import('../src/db/mysql.js');

        const user = await findOne(usersCollection, { email: TARGET_EMAIL });

        if (!user) {
            console.error('❌ User NOT FOUND in database.');
            console.log('Please run the seed script again.');
        } else {
            console.log('✅ User FOUND in database.');
            console.log('User Details:', JSON.stringify(user, null, 2));

            const pwdHash = user.password_hash || user.passwordHash;

            if (!pwdHash) {
                console.error('❌ User has NO PASSWORD HASH.');
            } else {
                console.log('Checking password match...');
                const match = await bcrypt.compare(TARGET_PASSWORD, pwdHash);

                if (match) {
                    console.log('✅ Password IS CORRECT (Locally verified).');
                    console.log('If API fails, it might be an issue with request parsing or tenant middleware.');
                } else {
                    console.error('❌ Password MISMATCH.');
                    console.log('The stored hash does not match "Admin@123".');
                }
            }
        }

    } catch (error) {
        console.error('DIAGNOSTIC ERROR:', error);
    } finally {
        await closeDB();
        console.log('--- DIAGNOSTIC END ---');
        process.exit(0);
    }
}

diagnose();
