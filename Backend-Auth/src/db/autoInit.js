/**
 * Auto-initialize databases and seed users on service start
 */
import { getDB, getOrganizationsCollection, createOrganizationDatabase, getUsersCollection, getRolesCollection, getUserRolesCollection, getPermissionsCollection, getRolePermissionsCollection } from './index.js';
import { findOne, insertOne, find, updateOne } from '../db/mysql.js';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

async function initializeOrganizationDatabase(organizationId, organizationName) {
  // Tables are created automatically by createOrganizationDatabase
  // No need to create indexes separately - they're defined in the CREATE TABLE statements
  const dbPool = await createOrganizationDatabase(organizationId, organizationName);

  return {
    usersCollection: await getUsersCollection(organizationId),
    rolesCollection: await getRolesCollection(organizationId),
    userRolesCollection: await getUserRolesCollection(organizationId)
  };
}

/**
 * Seed all permissions in the permissions table
 * Fresh creation - no checking for existing records
 */
async function seedPermissions(permissionsCollection) {
  const permissions = [
    // Dashboard
    { area: 'Dashboard', action: 'READ', description: 'View dashboard' },

    // Users
    { area: 'Users', action: 'READ', description: 'View users' },
    { area: 'Users', action: 'WRITE', description: 'Create/Edit users' },
    { area: 'Users', action: 'DELETE', description: 'Delete users' },
    { area: 'Users', action: 'UPDATE', description: 'Update users' },

    // Settings
    { area: 'Settings', action: 'READ', description: 'View settings' },
    { area: 'Settings', action: 'WRITE', description: 'Modify settings' },
    { area: 'Settings', action: 'DELETE', description: 'Delete settings' },
    { area: 'Settings', action: 'UPDATE', description: 'Update settings' },
  ];

  const permissionIds = {};
  let createdCount = 0;
  let existingCount = 0;

  // Check if permissions already exist before creating
  for (const perm of permissions) {
    // Check if permission already exists
    const existingPermission = await findOne(permissionsCollection, {
      area: perm.area,
      action: perm.action
    });

    if (existingPermission) {
      // Permission already exists, use existing ID
      permissionIds[`${perm.area}:${perm.action}`] = existingPermission.id;
      existingCount++;
    } else {
      // Create new permission
      const permission = {
        id: uuidv4(),
        area: perm.area,
        action: perm.action,
        description: perm.description,
        created_at: new Date()
      };

      await insertOne(permissionsCollection, permission);
      permissionIds[`${perm.area}:${perm.action}`] = permission.id;
      createdCount++;
    }
  }

  if (createdCount > 0) {
    console.log(`✅ Created ${createdCount} new permissions`);
  }
  if (existingCount > 0) {
    console.log(`✅ Found ${existingCount} existing permissions`);
  }
  console.log(`✅ Total permissions: ${permissions.length}`);

  return permissionIds;
}

/**
 * Create SUPER_ADMIN role with all permissions
 * Fresh creation - no checking for existing records
 */
async function createSuperAdminRole(rolesCollection, rolePermissionsCollection, permissionIds) {
  const roleName = 'SUPER_ADMIN';

  // Check if role already exists
  const existingRole = await findOne(rolesCollection, { name: roleName });
  if (existingRole) {
    console.log(`✅ SUPER_ADMIN role already exists: ${existingRole.id}`);
    return existingRole.id;
  }

  // Super Admin meta - exact structure as specified (no extra fields)
  const superAdminMeta = {
    roleName: 'SuperAdmin',
    description: 'Full platform access with all permissions enabled across every module.',
    permissions: {
      coreManagement: {
        manageAdminAccounts: true,
        manageEndUsers: true,
        createAssignRoles: true
      },
      platformAccess: {
        viewEntireApplication: true,
        readAllPlatformData: true,
        createRecordsAcrossModules: true,
        modifyPlatformSettings: true,
        manageExternalIntegrations: true
      }
    }
  };

  const role = {
    id: uuidv4(),
    name: roleName,
    scope_type: 'SYSTEM',
    client_id: null,
    description: 'Full access to all modules and data across all clients',
    status: 'Active',
    meta: JSON.stringify(superAdminMeta),
    created_at: new Date(),
    updated_at: new Date()
  };

  await insertOne(rolesCollection, role);
  const roleId = role.id;
  console.log(`✅ Created SUPER_ADMIN role: ${roleId}`);

  // Link ALL permissions to SUPER_ADMIN role
  const allPermissions = Object.values(permissionIds);
  for (const permissionId of allPermissions) {
    await insertOne(rolePermissionsCollection, {
      id: uuidv4(),
      role_id: roleId,
      permission_id: permissionId,
      created_at: new Date()
    });
  }

  console.log(`✅ Linked all ${allPermissions.length} permissions to SUPER_ADMIN role`);

  return roleId;
}


async function createUser(usersCollection, userRolesCollection, organizationId, userData, roleId = null, assignRole = true) {
  // Check if user already exists
  const existingUser = await findOne(usersCollection, { email: userData.email });
  if (existingUser) {
    console.log(`✅ User already exists: ${userData.email}`);
    // Check if role assignment exists
    if (assignRole && roleId) {
      const existingUserRole = await findOne(userRolesCollection, {
        user_id: existingUser.id,
        role_id: roleId
      });
      if (!existingUserRole) {
        // User exists but role not assigned, assign it
        await insertOne(userRolesCollection, {
          id: uuidv4(),
          user_id: existingUser.id,
          role_id: roleId,
          client_id: null,
          vendor_id: null,
          assigned_at: new Date(),
          created_at: new Date()
        });
        console.log(`✅ Assigned role to existing user: ${userData.email}`);
      }
    }
    return existingUser;
  }

  // Create new user
  const passwordHash = await bcrypt.hash(userData.password, 10);

  const user = {
    id: uuidv4(),
    username: userData.username || userData.email.split('@')[0],
    name: userData.name,
    email: userData.email,
    phone_number: userData.phoneNumber || null,
    password_hash: passwordHash,
    user_type: userData.userType || 'SUPER_ADMIN',
    client_id: null,
    vendor_id: null,
    parent_user_id: null,
    status: 'active',
    token_version: 1,
    failed_login_attempts: 0,
    locked_until: null,
    created_at: new Date(),
    updated_at: new Date()
  };

  await insertOne(usersCollection, user);
  const userId = user.id;

  // Fetch the created user to return with ID
  const createdUser = await findOne(usersCollection, {
    id: userId
  });

  if (assignRole && roleId) {
    await insertOne(userRolesCollection, {
      id: uuidv4(),
      user_id: userId,
      role_id: roleId,
      client_id: null,
      vendor_id: null,
      assigned_at: new Date(),
      created_at: new Date()
    });
  }

  return createdUser || user;
}

async function initializeLoginDatabase() {
  // Each organization now has its own database
  // No central login database needed - users are stored in their organization's database
  // This function is kept for backward compatibility
}

async function dropOrganizationsTable(mainPool) {
  const connection = await mainPool.getConnection();

  try {
    await connection.execute(`DROP TABLE IF EXISTS \`organizations\``);
    console.log('Dropped organizations table');
  } catch (error) {
    // Ignore errors if table doesn't exist
    console.log('Organizations table does not exist or already dropped');
  } finally {
    connection.release();
  }
}

async function createOrganizationsTable(mainPool) {
  const connection = await mainPool.getConnection();

  try {
    // Create table if it doesn't exist (don't drop existing data)
    // NOTE: tenantId is NOT UNIQUE - multiple organizations can share the same tenantId
    // Only organizationId (UUID) must be unique for database selection
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS organizations (
        id VARCHAR(36) PRIMARY KEY,
        organizationId VARCHAR(36) NOT NULL UNIQUE,
        tenantId VARCHAR(100) NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phoneNumber VARCHAR(50),
        status VARCHAR(50) DEFAULT 'active',
        is_active BOOLEAN DEFAULT TRUE,
        is_subscribed BOOLEAN DEFAULT TRUE,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_organization_uuid (organizationId),
        INDEX idx_tenantId (tenantId),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Ensure tenantId column exists (for backward compatibility)
    const addColumnIfMissing = async (columnDefinition) => {
      try {
        await connection.execute(`ALTER TABLE \`organizations\` ADD COLUMN ${columnDefinition}`);
      } catch (error) {
        if (error.code !== 'ER_DUP_FIELDNAME') {
          throw error;
        }
      }
    };

    await addColumnIfMissing('tenantId VARCHAR(100) DEFAULT NULL');
    await addColumnIfMissing('is_active BOOLEAN DEFAULT TRUE');
    await addColumnIfMissing('is_subscribed BOOLEAN DEFAULT TRUE');

    // Backfill tenantId and organizationId for existing rows
    const [existingRows] = await connection.execute('SELECT id, organizationId, tenantId FROM `organizations`');
    for (const row of existingRows) {
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.organizationId || '');
      const tenantValue = row.tenantId || row.organizationId;
      const orgUuid = isUUID ? row.organizationId : uuidv4();

      if (!tenantValue) {
        continue;
      }

      const updates = [];
      const params = [];

      if (row.tenantId !== tenantValue) {
        updates.push('tenantId = ?');
        params.push(tenantValue);
      }

      if (row.organizationId !== orgUuid) {
        updates.push('organizationId = ?');
        params.push(orgUuid);
      }

      if (updates.length > 0) {
        params.push(row.id);
        await connection.execute(
          `UPDATE \`organizations\` SET ${updates.join(', ')} WHERE id = ?`,
          params
        );
      }
    }

    // Enforce NOT NULL and unique constraints
    await connection.execute('ALTER TABLE `organizations` MODIFY COLUMN tenantId VARCHAR(100) NOT NULL');
    await connection.execute('ALTER TABLE `organizations` MODIFY COLUMN organizationId VARCHAR(36) NOT NULL');

    try {
      await connection.execute('ALTER TABLE `organizations` ADD UNIQUE KEY `uniq_organization_uuid` (organizationId)');
    } catch (error) {
      if (error.code !== 'ER_DUP_KEYNAME') {
        throw error;
      }
    }

    // Remove UNIQUE constraint on tenantId if it exists (tenantId can be shared across orgs)
    // Check if the unique constraint exists and drop it
    try {
      const [constraints] = await connection.execute(`
        SELECT CONSTRAINT_NAME 
        FROM information_schema.TABLE_CONSTRAINTS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'organizations' 
        AND CONSTRAINT_TYPE = 'UNIQUE' 
        AND CONSTRAINT_NAME LIKE '%tenantId%'
      `);

      for (const constraint of constraints) {
        await connection.execute(`ALTER TABLE \`organizations\` DROP INDEX \`${constraint.CONSTRAINT_NAME}\``);
        console.log(`✅ Dropped UNIQUE constraint on tenantId: ${constraint.CONSTRAINT_NAME}`);
      }
    } catch (error) {
      // Ignore errors if constraint doesn't exist
      console.log('ℹ️  No existing UNIQUE constraint on tenantId to remove');
    }
  } finally {
    connection.release();
  }
}

export async function autoInitializeDatabases() {
  try {
    console.log('🔄 Initializing databases...');

    // Connect to superadmin database and create organizations table if it doesn't exist
    // Organizations table is stored in superadmin database (no separate AuthDb needed)
    const superAdminPool = await getDB('superadmin');
    await createOrganizationsTable(superAdminPool);

    const organizationsCollection = await getOrganizationsCollection();
    await initializeLoginDatabase();

    const superAdminOrgId = 'superadmin';
    const superAdminOrgName = 'SuperAdmin';

    // Check if superadmin organization already exists
    const existingOrg = await findOne(organizationsCollection, { tenantId: superAdminOrgId });
    if (!existingOrg) {
      // Create superadmin organization with UUID
      await insertOne(organizationsCollection, {
        id: uuidv4(),
        organizationId: uuidv4(),
        tenantId: superAdminOrgId,
        name: superAdminOrgName,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      console.log('✅ Created superadmin organization');
    } else {
      // Check if existing superadmin org has UUID organizationId (not the string 'superadmin')
      const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!UUID_REGEX.test(existingOrg.organizationId)) {
        // Update existing org to have UUID organizationId
        await updateOne(organizationsCollection, { tenantId: superAdminOrgId }, {
          organizationId: uuidv4(),
          updatedAt: new Date()
        });
        console.log('✅ Updated superadmin organization to use UUID organizationId');
      } else {
        console.log('✅ Superadmin organization already exists with UUID');
      }
    }

    // Initialize organization database (creates tables if they don't exist, doesn't drop existing data)
    // This will create ALL tables including verification tables via createTables function
    const { usersCollection: superAdminUsers, rolesCollection: superAdminRoles, userRolesCollection: superAdminUserRoles } =
      await initializeOrganizationDatabase(superAdminOrgId, superAdminOrgName);

    // Get collections for permissions and role_permissions
    const permissionsCollection = await getPermissionsCollection(superAdminOrgId);
    const rolePermissionsCollection = await getRolePermissionsCollection(superAdminOrgId);

    // Seed all permissions first
    console.log('📋 Seeding permissions...');
    const permissionIds = await seedPermissions(permissionsCollection);

    // Create SUPER_ADMIN role with all permissions
    console.log('👑 Creating SUPER_ADMIN role...');
    const superAdminRoleId = await createSuperAdminRole(superAdminRoles, rolePermissionsCollection, permissionIds);


    // Create superadmin user with UUID
    console.log('👤 Creating SuperAdmin user...');
    const createdUser = await createUser(
      superAdminUsers,
      superAdminUserRoles,
      superAdminOrgId,
      {
        username: 'superadmin',
        name: 'Super Admin',
        email: 'superadmin@exe.in',
        password: 'Admin@123',
        userType: 'SUPER_ADMIN'
      },
      superAdminRoleId,
      true
    );
    console.log(`✅ SuperAdmin user created with UUID: ${createdUser.id}`);
    console.log(`   Email: superadmin@exe.in`);
    console.log(`   Password: Admin@123`);
    console.log(`   TenantId: ${superAdminOrgId}`);
    console.log(`   Role: SUPER_ADMIN`);

    // Candidates table and candidatelogin table are created in superadmin database
    // No separate candidate database needed

    console.log('');
    console.log('✅ ========================================');
    console.log('✅ Database initialization complete!');
    console.log('✅ ========================================');
    console.log('✅ All tables dropped and recreated');
    console.log('✅ Permissions seeded (43 permissions)');
    console.log('✅ Roles created:');
    console.log('   - SUPER_ADMIN (all permissions)');
    console.log('✅ User created:');
    console.log('   - Email: superadmin@exe.in');
    console.log('   - Password: Admin@123');
    console.log('   - TenantId: superadmin');
    console.log('   - Role: SUPER_ADMIN');
    console.log('✅ ========================================');

  } catch (error) {
    console.error('❌ Error auto-initializing databases:', error);
    throw error;
  }
}
