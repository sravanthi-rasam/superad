/**
 * Manual database restoration script
 * Recreates core tables and seeds superadmin data
 */
import { connectDB, closeDB } from '../src/db/index.js';
import { autoInitializeDatabases } from '../src/db/autoInit.js';

async function restore() {
    try {
        console.log('🚀 Starting database restoration...');

        // 1. Connect to MySQL
        console.log('📡 Connecting to MySQL...');
        await connectDB();

        // 2. Trigger auto-initialization
        // This will run CREATE TABLE IF NOT EXISTS for:
        // - organizations
        // - permissions
        // - roles
        // - users
        // - user_roles
        // - role_permissions
        console.log('🛠️ Recreating core tables...');
        await autoInitializeDatabases();

        console.log('\n✅ Restoration complete! Core tables in superadmin schema have been verified/recreated.');

    } catch (error) {
        console.error('\n❌ Restoration failed:', error);
    } finally {
        await closeDB();
        process.exit(0);
    }
}

restore();
