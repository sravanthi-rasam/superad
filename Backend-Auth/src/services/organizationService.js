import { getOrganizationsCollection, createOrganizationDatabase, getUsersCollection, getRolesCollection, getUserRolesCollection, getDatabaseName } from '../db/index.js';
import { findOne, insertOne, find, updateOne, deleteOne } from '../db/mysql.js';
import { getDB, connectDB } from '../db/mysql.js';
import bcrypt from 'bcrypt';
import { getFullPermissionRoleMeta } from '../constants/roleTemplates.js';
import { v4 as uuidv4 } from 'uuid';
import { getOrganizationContext } from '../utils/organizationResolver.js';

async function initializeOrganizationDatabase(organizationId, organizationName) {
  // Tables are created automatically by createOrganizationDatabase
  // No need to create indexes separately - they're defined in the CREATE TABLE statements
  await createOrganizationDatabase(organizationId, organizationName);
}

/**
 * Drop organization database if creation fails
 * @param {string} organizationId - Organization UUID
 * @param {string} organizationName - Organization name
 */
async function dropOrganizationDatabase(organizationId, organizationName) {
  try {
    const dbName = getDatabaseName(organizationName || '', organizationId);
    // Connect to get the pool
    const mainPool = await connectDB();
    await mainPool.execute(`DROP DATABASE IF EXISTS \`${dbName}\``);
    console.log(`🗑️ Dropped database: ${dbName} (cleanup after failed organization creation)`);
  } catch (error) {
    console.error(`Error dropping database during cleanup:`, error);
    // Don't throw - cleanup errors shouldn't prevent the original error from being thrown
  }
}

async function createAdminRole(rolesCollection, organizationId, roleMeta = null) {
  const roleName = 'ADMIN';

  // Tenant is determined by database connection, not a column
  const existingRole = await findOne(rolesCollection, {
    name: roleName
  });

  if (existingRole) {
    return existingRole.id;
  }

  const adminMeta = roleMeta || getFullPermissionRoleMeta();

  // Roles table doesn't have tenantId column - tenant is determined by database
  // Roles table schema: id, name, scope_type, client_id, description, status, meta, created_at, updated_at
  const role = {
    name: roleName,
    scope_type: 'CLIENT_DEFINED', // ADMIN role is client-defined
    description: 'Admin role for organization',
    status: 'Active',
    meta: JSON.stringify(adminMeta), // Store as JSON string
    created_at: new Date(),
    updated_at: new Date()
  };

  const result = await insertOne(rolesCollection, role);
  return result.insertId;
}

function generateUsername(email, organizationName) {
  const emailUsername = email.split('@')[0];
  const orgPrefix = organizationName.substring(0, 4).toLowerCase().replace(/\s+/g, '');
  return `${orgPrefix}_${emailUsername}`.substring(0, 20);
}

function generatePassword() {
  const length = 12;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return password;
}

export async function createOrganizationWithAdmin(organizationName, email, phoneNumber, roleTemplateMeta = null, roleName = null) {
  const organizationsCollection = await getOrganizationsCollection();

  const trimmedOrgName = organizationName.substring(0, 8).trim();
  if (!trimmedOrgName) {
    throw new Error('Organization name must be at least 1 character');
  }

  // Generate UUIDs for primary id and organizationId
  const orgId = uuidv4(); // Primary identifier
  const organizationUUID = uuidv4(); // Secondary identifier exposed as organizationId

  // Use organizationId (UUID) for database naming first to get the actual database name
  // Then use that database name as tenantId (tenantId IS the database name)
  const databaseName = getDatabaseName(trimmedOrgName, organizationUUID);
  const tenantId = databaseName; // tenantId is the database name

  // Check if organizationId already exists (shouldn't happen with UUID, but safety check)
  const existingOrgById = await findOne(organizationsCollection, {
    organizationId: organizationUUID
  });
  if (existingOrgById) {
    throw new Error(`Organization with organizationId ${organizationUUID} already exists`);
  }

  // tenantId uniqueness check removed - multiple orgs can share the same tenantId

  const organization = {
    id: orgId,
    organizationId: organizationUUID,
    tenantId: tenantId,
    name: trimmedOrgName,
    email: email,
    phoneNumber: phoneNumber,
    status: 'active',
    is_active: false,
    is_subscribed: false,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  // Track what has been created for cleanup if needed
  let organizationCreated = false;
  let databaseCreated = false;

  try {
    // Step 1: Insert organization record
    await insertOne(organizationsCollection, organization);
    organizationCreated = true;

    // Step 2: Initialize database and tables for this organization
    // Use organizationId (UUID) for database creation, not tenantId
    await initializeOrganizationDatabase(organizationUUID, trimmedOrgName);
    databaseCreated = true;

    // Step 3: Use organizationId (UUID) for database operations
    const usersCollection = await getUsersCollection(organizationUUID);
    const rolesCollection = await getRolesCollection(organizationUUID);
    const userRolesCollection = await getUserRolesCollection(organizationUUID);

    // Step 4: Create admin role
    const adminRoleId = await createAdminRole(rolesCollection, organizationUUID, roleTemplateMeta);

    // Step 5: Check if user already exists
    // Tenant is determined by database connection, not a column
    const existingUser = await findOne(usersCollection, {
      email: email
    });

    if (existingUser) {
      throw new Error('Admin user already exists with this email in this organization');
    }

    // Step 6: Create admin user
    const username = generateUsername(email, trimmedOrgName);

    // Default password for all new admins
    const defaultPassword = 'Admin@123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    // Users table uses snake_case column names and doesn't have tenantId column
    const user = {
      username: username,
      name: trimmedOrgName,
      email: email,
      phone_number: phoneNumber, // snake_case
      password_hash: passwordHash, // snake_case
      user_type: 'ADMIN', // user_type instead of role
      status: 'inactive',
      token_version: 1, // snake_case
      failed_login_attempts: 0, // snake_case
      created_at: new Date(), // snake_case
      updated_at: new Date() // snake_case
    };

    const userResult = await insertOne(usersCollection, user);
    const userId = userResult.insertId; // UUID string

    // Step 7: Assign role to user
    await insertOne(userRolesCollection, {
      user_id: userId,
      role_id: adminRoleId, // UUID string (MySQL uses snake_case column names)
      client_id: null,
      vendor_id: null,
      assigned_at: new Date(),
      created_at: new Date()
    });

    // Step 8: Seed initial credits - DISABLED per user request (Lazy initialization)
    // await seedAdminCredits(organizationUUID, trimmedOrgName, userId);

    // All steps completed successfully - return result
    return {
      organization: {
        id: orgId,
        organizationId: organizationUUID,
        tenantId: tenantId, // tenantId is the database name
        name: trimmedOrgName,
        email: email,
        phoneNumber: phoneNumber,
        database: databaseName,
        isActive: false,
        isSubscribed: false
      },
      admin: {
        id: userId, // UUID string
        username: username,
        email: email,
        phoneNumber: phoneNumber,
        role: 'ADMIN',
        tenantId: tenantId, // tenantId is the database name
        password: defaultPassword,
        status: 'inactive'
      }
    };
  } catch (error) {
    // Cleanup: If database was created but operation failed, clean up
    if (databaseCreated) {
      console.error(`❌ Organization creation failed after database creation. Cleaning up...`);
      try {
        await dropOrganizationDatabase(organizationUUID, trimmedOrgName);
      } catch (cleanupError) {
        console.error(`Error during database cleanup:`, cleanupError);
      }
    }

    // Cleanup: If organization record was created, delete it
    if (organizationCreated) {
      try {
        await deleteOne(organizationsCollection, { organizationId: organizationUUID });
        console.log(`🗑️ Deleted organization record: ${organizationUUID} (cleanup after failed creation)`);
      } catch (cleanupError) {
        console.error(`Error during organization record cleanup:`, cleanupError);
      }
    }

    // Re-throw the original error
    throw error;
  }
}

async function seedAdminCredits(organizationUUID, organizationName, adminId) {
  const adminCreditsCollection = await getAdminCreditsCollection();

  const document = {
    id: uuidv4(),
    admin_id: adminId,
    organization_id: organizationUUID,
    company: organizationName,
    screening_balance: 450,
    screening_price: 10,
    short_screen_balance: 200,
    short_screen_price: 5,
    ai_assess_balance: 150,
    ai_assess_price: 15,
    bg_verify_balance: 80,
    bg_verify_price: 25,
    created_at: new Date(),
    updated_at: new Date()
  };

  await insertOne(adminCreditsCollection, document);
}

function parseRoleMeta(meta) {
  if (!meta) {
    return {};
  }
  if (typeof meta === 'object') {
    return meta;
  }
  try {
    return JSON.parse(meta);
  } catch (error) {
    return {};
  }
}

function mapRoleRow(role) {
  return {
    id: role.id,
    name: role.name,
    scopeType: role.scope_type,
    status: role.status,
    clientId: role.client_id,
    meta: parseRoleMeta(role.meta),
    createdAt: role.created_at,
    updatedAt: role.updated_at
  };
}

/**
 * Get all users for a specific organization (resolved via UUID or tenantId).
 */
export async function getOrganizationUsersData(organizationIdentifier, options = {}) {
  const context = options.context || await getOrganizationContext(organizationIdentifier);
  const organizationId = context.organizationId;
  const tenantId = context.tenantId;

  let users = [];
  let roles = [];
  let userRoles = [];

  try {
    // For superadmin, users/roles/user_roles live in the "superadmin" database directly
    const dbKey = tenantId === 'superadmin' ? 'superadmin' : organizationId;

    const [usersCollection, rolesCollection, userRolesCollection] = await Promise.all([
      getUsersCollection(dbKey),
      getRolesCollection(dbKey),
      getUserRolesCollection(dbKey)
    ]);

    [users, roles, userRoles] = await Promise.all([
      find(usersCollection, {}),
      find(rolesCollection, {}),
      find(userRolesCollection, {})
    ]);
  } catch (error) {
    const message = error?.message || "";
    // If the tenant database has not been initialized yet, return no users instead of 500
    if (message.includes("does not exist") || message.includes("initialize the organization first")) {
      return {
        organization: context,
        users: []
      };
    }
    throw error;
  }

  const roleMap = new Map(roles.map(role => [role.id, mapRoleRow(role)]));
  const userRoleMap = new Map();

  userRoles.forEach(link => {
    if (!roleMap.has(link.role_id)) {
      return;
    }
    if (!userRoleMap.has(link.user_id)) {
      userRoleMap.set(link.user_id, []);
    }
    userRoleMap.get(link.user_id).push(roleMap.get(link.role_id));
  });

  const normalizedUsers = users.map(user => ({
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    phoneNumber: user.phone_number,
    userType: user.user_type,
    status: user.status,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    roles: userRoleMap.get(user.id) || []
  }));

  return {
    organization: context,
    users: normalizedUsers
  };
}

function normalizeTimestamp(value) {
  return value instanceof Date || typeof value === 'string' ? value : null;
}

export async function getAdminOrganizations() {
  const organizationsCollection = await getOrganizationsCollection();
  const organizations = await find(organizationsCollection, {});
  const results = [];

  for (const org of organizations) {
    if (org.organizationId === 'superadmin') {
      continue;
    }
    let adminUser = null;
    try {
      const usersCollection = await getUsersCollection(org.organizationId);
      const rolesCollection = await getRolesCollection(org.organizationId);
      const userRolesCollection = await getUserRolesCollection(org.organizationId);

      const adminRole = await findOne(rolesCollection, { name: 'ADMIN' });
      if (adminRole) {
        const userRoles = await find(userRolesCollection, { role_id: adminRole.id });
        if (userRoles && userRoles.length > 0) {
          adminUser = await findOne(usersCollection, { id: userRoles[0].user_id });
        }
      }
    } catch (error) {
      console.error(`Error fetching admin user for ${org.organizationId}:`, error);
    }

    if (!adminUser) {
      continue;
    }

    results.push({
      id: org.id,
      organizationId: org.organizationId,
      company: org.name,
      email: org.email,
      phoneNumber: org.phoneNumber,
      status: adminUser?.status || (org.is_active ? 'active' : 'inactive'),
      userId: adminUser?.id || null,
      isActive: Boolean(org.is_active),
      isSubscribed: Boolean(org.is_subscribed),
      createdAt: normalizeTimestamp(org.createdAt || org.created_at),
      updatedAt: normalizeTimestamp(org.updatedAt || org.updated_at),
    });
  }

  return results;
}

export async function getOrganizationRolesData(organizationIdentifier, options = {}) {
  const context = options.context || await getOrganizationContext(organizationIdentifier);
  // Use organizationId (UUID) for database operations, not tenantId
  const organizationId = context.organizationId;

  const rolesCollection = await getRolesCollection(organizationId);
  const roles = await find(rolesCollection, {});

  return {
    organization: context,
    roles: roles.map(mapRoleRow)
  };
}
