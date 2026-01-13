/**
 * MySQL Database Module
 * 
 * Production-ready MySQL database connection and operations module.
 * Handles connection pooling, table creation, and essential CRUD operations.
 * 
 * @module db/mysql
 */

import mysql from 'mysql2/promise';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/index.js';

// ============================================================================
// CONNECTION MANAGEMENT
// ============================================================================

let pool = null;
const dbCache = new Map(); // Cache for different organization database connections

/**
 * Get database name for an organization
 * @param {string} organizationName - Organization name
 * @param {string} organizationId - Organization UUID
 * @returns {string} Database name
 */
export function getDatabaseName(organizationName, organizationId) {
  if (!organizationId || organizationId === 'default') {
    return 'superadmin';
  }

  if (organizationId === 'superadmin') {
    return 'superadmin';
  }

  const orgNamePrefix = organizationName.substring(0, 8).toLowerCase().replace(/\s+/g, '');
  const orgIdSuffix = organizationId.slice(-5);

  return `${orgNamePrefix}${orgIdSuffix}`;
}

/**
 * Create MySQL connection pool
 * @returns {Promise<mysql.Pool>} Connection pool
 */
export async function connectDB() {
  if (!pool) {
    try {
      pool = mysql.createPool({
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        waitForConnections: true,
        connectionLimit: config.db.connectionLimit,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 0,
      });

      const connection = await pool.getConnection();
      await connection.ping();
      connection.release();

      console.log('✅ MySQL connection pool created successfully');
      return pool;
    } catch (error) {
      console.error('❌ Failed to connect to MySQL:', error);
      throw error;
    }
  }
  return pool;
}

/**
 * Get database connection for a specific organization
 * @param {string} organizationId - Organization UUID
 * @param {string} organizationName - Organization name (optional)
 * @returns {Promise<mysql.Pool>} MySQL connection pool
 */
export async function getDB(organizationId = null, organizationName = null) {
  if (!pool) {
    await connectDB();
  }

  const dbName = getDatabaseName(organizationName || '', organizationId);

  if (dbCache.has(dbName)) {
    return dbCache.get(dbName);
  }

  const tempPool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    waitForConnections: true,
    connectionLimit: 1,
    queueLimit: 0,
  });

  const tempConnection = await tempPool.getConnection();
  try {
    const [databases] = await tempConnection.execute(
      `SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?`,
      [dbName]
    );

    if (databases.length === 0 && dbName) {
      if (organizationId === 'superadmin') {
        console.log(`Creating database: ${dbName}`);
        await tempConnection.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
      } else {
        console.warn(`Database ${dbName} does not exist for organizationId ${organizationId}`);
        throw new Error(`Database ${dbName} does not exist. Please initialize the organization first.`);
      }
    }
  } finally {
    tempConnection.release();
    await tempPool.end();
  }

  const dbPool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: dbName,
    waitForConnections: true,
    connectionLimit: config.db.connectionLimit,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });

  dbCache.set(dbName, dbPool);
  return dbPool;
}

/**
 * Get database connection using tenantId directly as database name
 * @param {string} tenantId - Database name
 * @returns {Promise<mysql.Pool>} MySQL connection pool
 */
export async function getDBByTenantId(tenantId) {
  if (!pool) {
    await connectDB();
  }

  const dbName = tenantId === 'candidate' ? 'candidates' : tenantId;

  if (dbCache.has(dbName)) {
    return dbCache.get(dbName);
  }

  const tempPool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    waitForConnections: true,
    connectionLimit: 1,
    queueLimit: 0,
  });

  const tempConnection = await tempPool.getConnection();
  try {
    const [databases] = await tempConnection.execute(
      `SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?`,
      [dbName]
    );

    if (databases.length === 0) {
      throw new Error(`Database "${dbName}" does not exist`);
    }
  } finally {
    tempConnection.release();
    await tempPool.end();
  }

  const dbPool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: dbName,
    waitForConnections: true,
    connectionLimit: config.db.connectionLimit,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });

  dbCache.set(dbName, dbPool);
  return dbPool;
}

/**
 * Close MySQL connection pool
 * @returns {Promise<void>}
 */
export async function closeDB() {
  if (pool) {
    await pool.end();
    pool = null;

    for (const [dbName, dbPool] of dbCache.entries()) {
      await dbPool.end();
    }
    dbCache.clear();

    console.log('✅ MySQL connection pools closed');
  }
}

/**
 * Create database for an organization
 * @param {string} organizationId - Organization UUID
 * @param {string} organizationName - Organization name
 * @returns {Promise<mysql.Pool>} Database pool
 */
export async function createOrganizationDatabase(organizationId, organizationName) {
  const dbName = getDatabaseName(organizationName || '', organizationId);

  if (!pool) {
    await connectDB();
  }

  await pool.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  console.log(`✅ Database created/verified: ${dbName}`);

  const dbPool = await getDB(organizationId, organizationName);
  await createTables(dbPool, organizationId);

  return dbPool;
}

// ============================================================================
// TABLE CREATION
// ============================================================================

/**
 * Create all tables for an organization database
 * Only includes tables required for the verification system
 * @param {mysql.Pool} dbPool - Database pool
 * @param {string} organizationId - Organization ID
 * @returns {Promise<void>}
 */
async function createTables(dbPool, organizationId) {
  const connection = await dbPool.getConnection();

  try {

    // 1. Users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        username VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(50),
        company_name VARCHAR(255),
        user_type VARCHAR(50) NOT NULL,
        client_id VARCHAR(36),
        vendor_id VARCHAR(36),
        parent_user_id VARCHAR(36),
        status VARCHAR(50) DEFAULT 'active',
        token_version INT DEFAULT 1,
        failed_login_attempts INT DEFAULT 0,
        locked_until DATETIME NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_email (email),
        INDEX idx_user_type (user_type),
        INDEX idx_status (status),
        INDEX idx_client_id (client_id),
        INDEX idx_vendor_id (vendor_id),
        INDEX idx_parent_user_id (parent_user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 1a. Organizations table (needed for autoInit)
    if (organizationId === 'superadmin') {
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS organizations (
          id VARCHAR(36) PRIMARY KEY,
          organizationId VARCHAR(36) NOT NULL,
          tenantId VARCHAR(100) NOT NULL,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255),
          phoneNumber VARCHAR(50),
          status VARCHAR(50) DEFAULT 'active',
          is_active BOOLEAN DEFAULT TRUE,
          is_subscribed BOOLEAN DEFAULT TRUE,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
          updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY uniq_organization_uuid (organizationId),
          INDEX idx_tenantId (tenantId),
          INDEX idx_organizationId (organizationId),
          INDEX idx_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    }

    // 1b. Permissions table (needed for all organizations - only created in superadmin for global catalog)
    if (organizationId === 'superadmin') {
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS permissions (
          id VARCHAR(36) PRIMARY KEY,
          area VARCHAR(100) NOT NULL,
          action VARCHAR(50) NOT NULL,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY unique_area_action (area, action),
          INDEX idx_area (area),
          INDEX idx_action (action)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    }

    // 1c. Roles table (needed for ALL organizations)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS roles (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        scope_type VARCHAR(50),
        client_id VARCHAR(36),
        description TEXT,
        status VARCHAR(50) DEFAULT 'Active',
        meta TEXT,
        permissions JSON,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_name (name),
        INDEX idx_name (name),
        INDEX idx_scope_type (scope_type),
        INDEX idx_client_id (client_id),
        INDEX idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 1d. User Roles table (needed for ALL organizations)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) NOT NULL,
        role_id VARCHAR(36) NOT NULL,
        client_id VARCHAR(36),
        vendor_id VARCHAR(36),
        assigned_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_role (user_id, role_id),
        INDEX idx_user_id (user_id),
        INDEX idx_role_id (role_id),
        INDEX idx_client_id (client_id),
        INDEX idx_vendor_id (vendor_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 1e. Role Permissions table (needed for all organizations - only created in superadmin for global catalog)
    if (organizationId === 'superadmin') {
      await connection.execute(`
        CREATE TABLE IF NOT EXISTS role_permissions (
          id VARCHAR(36) PRIMARY KEY,
          role_id VARCHAR(36) NOT NULL,
          permission_id VARCHAR(36) NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
          FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
          UNIQUE KEY unique_role_permission (role_id, permission_id),
          INDEX idx_role_id (role_id),
          INDEX idx_permission_id (permission_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    }

    // ========================================================================
    // ADDITIONAL TABLES (Verification, Jobs, Candidates, etc.)
    // These are created for all organizations including superadmin
    // ========================================================================

    // 2. Jobs table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS jobs(
      id VARCHAR(36) PRIMARY KEY,
      job_id VARCHAR(50) UNIQUE,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      location VARCHAR(255),
      employment_type VARCHAR(100),
      salary_min DECIMAL(15, 2),
      salary_max DECIMAL(15, 2),
      experience_min INT,
      experience_max INT,
      skills_required JSON,
      optional_skills JSON,
      domain VARCHAR(100),
      status VARCHAR(50) DEFAULT 'open',
      open_positions INT DEFAULT 1,
      priority_level VARCHAR(50),
      application_deadline DATETIME,
      created_by VARCHAR(36),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_job_status(status),
      INDEX idx_job_id(job_id)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
      `);

    // 3. Candidates table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS candidates(
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone_number VARCHAR(50),
        status VARCHAR(50) DEFAULT 'active',
        resume_url TEXT,
        profile_data JSON,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_candidate_email(email),
        INDEX idx_candidate_status(status)
      ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
        `);

    // 4. Candidate Login table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS candidatelogin(
          id VARCHAR(36) PRIMARY KEY,
          candidate_id VARCHAR(36) NOT NULL,
          email VARCHAR(255) NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          token_version INT DEFAULT 1,
          status VARCHAR(50) DEFAULT 'active',
          last_login DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY unique_login_email(email),
          FOREIGN KEY(candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
          INDEX idx_candidate_id(candidate_id)
        ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
          `);

    // 5. Candidate Payments table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS candidate_payments(
            id VARCHAR(36) PRIMARY KEY,
            candidate_id VARCHAR(36) NOT NULL,
            amount DECIMAL(15, 2) NOT NULL,
            currency VARCHAR(10) DEFAULT 'INR',
            status VARCHAR(50) DEFAULT 'pending',
            razorpay_order_id VARCHAR(255),
            razorpay_payment_id VARCHAR(255),
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
            INDEX idx_payment_status(status)
          ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
            `);

    // 6. Clients table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS clients(
              id VARCHAR(36) PRIMARY KEY,
              name VARCHAR(255) NOT NULL,
              industry VARCHAR(100),
              contact_email VARCHAR(255),
              status VARCHAR(50) DEFAULT 'active',
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
              `);

    // 7. Vendors table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS vendors(
                id VARCHAR(36) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                service_type VARCHAR(100),
                contact_email VARCHAR(255),
                status VARCHAR(50) DEFAULT 'active',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
              ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                `);

    // 8. Job Candidates mapping
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS job_candidates(
                  id VARCHAR(36) PRIMARY KEY,
                  job_id VARCHAR(36) NOT NULL,
                  candidate_id VARCHAR(36) NOT NULL,
                  status VARCHAR(50) DEFAULT 'applied',
                  match_score DECIMAL(5, 2),
                  applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                  FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE,
                  FOREIGN KEY(candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
                  UNIQUE KEY unique_job_candidate(job_id, candidate_id)
                ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                  `);

    // 9. Job Visibility Settings
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS job_visibility_settings(
                    id VARCHAR(36) PRIMARY KEY,
                    job_id VARCHAR(36) NOT NULL,
                    is_public BOOLEAN DEFAULT TRUE,
                    target_audience JSON,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE
                  ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                    `);

    // 10. Verifications central table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verifications(
                      id VARCHAR(36) PRIMARY KEY,
                      type VARCHAR(100) NOT NULL,
                      user_id VARCHAR(36),
                      entity_id VARCHAR(36),
                      status VARCHAR(50) DEFAULT 'pending',
                      outcome VARCHAR(50),
                      initiated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                      completed_at DATETIME,
                      INDEX idx_verif_status(status),
                      INDEX idx_verif_type(type)
                    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                      `);

    // 11. Verification Criminal details
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verification_criminal(
                        id VARCHAR(36) PRIMARY KEY,
                        verification_id VARCHAR(36) NOT NULL,
                        details JSON,
                        FOREIGN KEY(verification_id) REFERENCES verifications(id) ON DELETE CASCADE
                      ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                        `);

    // 12. Verification Education details
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verification_education(
                          id VARCHAR(36) PRIMARY KEY,
                          verification_id VARCHAR(36) NOT NULL,
                          details JSON,
                          FOREIGN KEY(verification_id) REFERENCES verifications(id) ON DELETE CASCADE
                        ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                          `);

    // 13. Verification Experience details
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verification_experience(
                            id VARCHAR(36) PRIMARY KEY,
                            verification_id VARCHAR(36) NOT NULL,
                            details JSON,
                            FOREIGN KEY(verification_id) REFERENCES verifications(id) ON DELETE CASCADE
                          ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                            `);

    // 14. Verification Emergency Contacts
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verification_emergency_contacts(
                              id VARCHAR(36) PRIMARY KEY,
                              verification_id VARCHAR(36) NOT NULL,
                              details JSON,
                              FOREIGN KEY(verification_id) REFERENCES verifications(id) ON DELETE CASCADE
                            ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                              `);

    // 15. Verification Identification Details
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verification_identification_details(
                                id VARCHAR(36) PRIMARY KEY,
                                verification_id VARCHAR(36) NOT NULL,
                                details JSON,
                                FOREIGN KEY(verification_id) REFERENCES verifications(id) ON DELETE CASCADE
                              ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                                `);

    // 16. Verification Personal Details
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS verification_personal_details(
                                  id VARCHAR(36) PRIMARY KEY,
                                  verification_id VARCHAR(36) NOT NULL,
                                  details JSON,
                                  FOREIGN KEY(verification_id) REFERENCES verifications(id) ON DELETE CASCADE
                                ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
                                  `);

    // 17. Admin Login table (for specialized login tracking)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS adminlogin(
          id VARCHAR(36) PRIMARY KEY,
          user_id VARCHAR(36) NOT NULL,
          email VARCHAR(255) NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          token_version INT DEFAULT 1,
          status VARCHAR(50) DEFAULT 'active',
          last_login DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY unique_admin_login_email(email),
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
          INDEX idx_user_id(user_id)
        ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
          `);

    // 18. Admin Credits table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS admin_credits(
          id VARCHAR(36) PRIMARY KEY,
          organization_id VARCHAR(36),
          total_credits DECIMAL(15, 2) DEFAULT 0,
          used_credits DECIMAL(15, 2) DEFAULT 0,
          remaining_credits DECIMAL(15, 2) DEFAULT 0,
          last_updated DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_org_id(organization_id)
      ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci
    `);

    console.log(`✅ Core tables created for database: ${organizationId || 'main'} `);
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  } finally {
    connection.release();
  }
}

// ============================================================================
// DATA OPERATIONS (CRUD)
// ============================================================================

/**
 * Find one document matching the query
 * @param {Object} collection - Collection object with pool and table
 * @param {Object} query - Query object
 * @returns {Promise<Object|null>} Found document or null
 */
export async function findOne(collection, query) {
  const { pool, table } = collection;
  const connection = await pool.getConnection();

  try {
    const conditions = [];
    const values = [];

    for (const [key, value] of Object.entries(query)) {
      conditions.push(`\`${key}\` = ?`);
      values.push(value);
    }

    const sql = `SELECT * FROM \`${table}\` WHERE ${conditions.join(' AND ')} LIMIT 1`;
    const [rows] = await connection.execute(sql, values);
    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.error(`Error in findOne for table ${table}:`, error);
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Insert one document
 * @param {Object} collection - Collection object with pool and table
 * @param {Object} document - Document to insert
 * @returns {Promise<Object>} Insert result with insertedId
 */
export async function insertOne(collection, document) {
  const { pool, table } = collection;
  const connection = await pool.getConnection();

  try {
    if (!document.id) {
      document.id = uuidv4();
    }

    const sanitizedDoc = {};
    for (const [key, value] of Object.entries(document)) {
      sanitizedDoc[key] = value === undefined ? null : value;
    }

    const keys = Object.keys(sanitizedDoc);
    const placeholders = keys.map(() => '?').join(', ');
    const values = Object.values(sanitizedDoc);

    const sql = `INSERT INTO \`${table}\` (\`${keys.join('`, `')}\`) VALUES (${placeholders})`;
    await connection.execute(sql, values);

    return {
      insertedId: sanitizedDoc.id,
      insertId: sanitizedDoc.id
    };
  } catch (error) {
    console.error(`Error in insertOne for table ${table}:`, error);
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Update one document
 * @param {Object} collection - Collection object with pool and table
 * @param {Object} filter - Filter object
 * @param {Object} update - Update object (supports $set operator)
 * @returns {Promise<Object>} Update result with modifiedCount
 */
export async function updateOne(collection, filter, update) {
  const { pool, table } = collection;
  const connection = await pool.getConnection();

  try {
    const setFields = update.$set || update;
    const setClauses = [];
    const setValues = [];

    for (const [key, value] of Object.entries(setFields)) {
      if (value === undefined) continue;
      setClauses.push(`\`${key}\` = ?`);
      setValues.push(value === undefined ? null : value);
    }

    if (setClauses.length === 0) {
      return { modifiedCount: 0, matchedCount: 0 };
    }

    const whereClauses = [];
    const whereValues = [];

    for (const [key, value] of Object.entries(filter)) {
      if (key === '_id') {
        whereClauses.push('`id` = ?');
        whereValues.push(value);
      } else {
        whereClauses.push(`\`${key}\` = ?`);
        whereValues.push(value);
      }
    }

    const sql = `UPDATE \`${table}\` SET ${setClauses.join(', ')} WHERE ${whereClauses.join(' AND ')}`;
    const [result] = await connection.execute(sql, [...setValues, ...whereValues]);

    return {
      modifiedCount: result.affectedRows,
      matchedCount: result.affectedRows
    };
  } catch (error) {
    console.error(`Error in updateOne for table ${table}:`, error);
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Delete one document
 * @param {Object} collection - Collection object with pool and table
 * @param {Object} filter - Filter object
 * @returns {Promise<Object>} Delete result with deletedCount
 */
export async function deleteOne(collection, filter) {
  const { pool, table } = collection;
  const connection = await pool.getConnection();

  try {
    const whereClauses = [];
    const values = [];

    for (const [key, value] of Object.entries(filter)) {
      if (key === '_id') {
        whereClauses.push('`id` = ?');
        values.push(value);
      } else {
        whereClauses.push(`\`${key}\` = ?`);
        values.push(value);
      }
    }

    const sql = `DELETE FROM \`${table}\` WHERE ${whereClauses.join(' AND ')}`;
    const [result] = await connection.execute(sql, values);

    return {
      deletedCount: result.affectedRows
    };
  } catch (error) {
    console.error(`Error in deleteOne for table ${table}:`, error);
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Find multiple documents
 * @param {Object} collection - Collection object with pool and table
 * @param {Object} query - Query object (supports operators like $gt, $lt, $in, etc.)
 * @returns {Promise<Array>} Array of found documents
 */
export async function find(collection, query = {}) {
  const { pool, table } = collection;
  const connection = await pool.getConnection();

  try {
    const conditions = [];
    const values = [];

    for (const [key, value] of Object.entries(query)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        if (value.$gt) {
          conditions.push(`\`${key}\` > ?`);
          values.push(value.$gt);
        } else if (value.$lt) {
          conditions.push(`\`${key}\` < ?`);
          values.push(value.$lt);
        } else if (value.$gte) {
          conditions.push(`\`${key}\` >= ?`);
          values.push(value.$gte);
        } else if (value.$lte) {
          conditions.push(`\`${key}\` <= ?`);
          values.push(value.$lte);
        } else if (value.$ne) {
          conditions.push(`\`${key}\` != ?`);
          values.push(value.$ne);
        } else if (value.$in) {
          const placeholders = value.$in.map(() => '?').join(', ');
          conditions.push(`\`${key}\` IN (${placeholders})`);
          values.push(...value.$in);
        }
      } else {
        conditions.push(`\`${key}\` = ?`);
        values.push(value);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT * FROM \`${table}\` ${whereClause}`;
    const [rows] = await connection.execute(sql, values);

    return rows;
  } catch (error) {
    console.error(`Error in find for table ${table}:`, error);
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Normalize user object (convert _id to id)
 * @param {Object} user - User object
 * @returns {Object|null} Normalized user object
 */
export function normalizeUser(user) {
  if (!user) return null;
  return {
    ...user,
    _id: user.id || user._id,
    id: user.id || user._id
  };
}

// ============================================================================
// COLLECTION HELPERS
// ============================================================================

/**
 * Get organization metadata (name and tenantId)
 * @param {string} organizationId - Organization UUID
 * @returns {Promise<Object|null>} Metadata or null
 */
export async function getOrganizationMetadata(organizationId) {
  if (!organizationId || organizationId === 'default' || organizationId === 'superadmin') {
    return { name: 'SuperAdmin', tenantId: 'superadmin' };
  }

  try {
    const superAdminPool = await getDB('superadmin');
    let [rows] = await superAdminPool.execute(
      'SELECT name, tenantId FROM organizations WHERE organizationId = ?',
      [organizationId]
    );

    if (rows.length === 0) {
      // Try finding by tenantId directly if it was passed instead of UUID
      [rows] = await superAdminPool.execute(
        'SELECT name, tenantId FROM organizations WHERE tenantId = ?',
        [organizationId]
      );
    }

    return rows.length > 0 ? rows[0] : null;
  } catch (error) {
    console.error('Error fetching organization metadata:', error);
    return null;
  }
}

/**
 * Get organization name helper
 * @param {string} organizationId 
 * @returns {Promise<string|null>}
 */
export async function getOrganizationName(organizationId) {
  const meta = await getOrganizationMetadata(organizationId);
  return meta ? meta.name : null;
}

/**
 * Get collection helper - returns pool and table name
 * @param {string} organizationId - Organization ID
 * @param {string} tableName - Table name
 * @returns {Promise<Object>} Collection object with pool and table
 */
async function getCollection(organizationId, tableName) {
  const meta = await getOrganizationMetadata(organizationId);
  let dbPool;

  if (meta && meta.tenantId) {
    // If we have a tenantId from the database, use it directly (it refers to the database name)
    if (meta.tenantId === 'superadmin') {
      dbPool = await getDB('superadmin');
    } else {
      // For all other organizations, use the tenantId column value as the database name
      dbPool = await getDBByTenantId(meta.tenantId);
    }
  } else {
    // Fallback for cases where metadata isn't found (though it should be)
    dbPool = await getDB(organizationId);
  }

  return { pool: dbPool, table: tableName };
}

// Export collection getters
export async function getUsersCollection(organizationId) {
  return await getCollection(organizationId, 'users');
}

export async function getRolesCollection(organizationId) {
  return await getCollection(organizationId, 'roles');
}

export async function getUserRolesCollection(organizationId) {
  return await getCollection(organizationId, 'user_roles');
}

export async function getPermissionsCollection(organizationId) {
  return await getCollection(organizationId, 'permissions');
}

export async function getRolePermissionsCollection(organizationId) {
  return await getCollection(organizationId, 'role_permissions');
}

export async function getOrganizationsCollection() {
  const dbPool = await getDB('superadmin');
  return { pool: dbPool, table: 'organizations' };
}

export async function getAdminCreditsCollection() {
  const dbPool = await getDB('superadmin');
  return { pool: dbPool, table: 'admin_credits' };
}

export async function getLoginDB() {
  return await getDB('superadmin');
}

export async function getLoginUsersCollection() {
  return await getDB('superadmin');
}

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default {
  connectDB,
  getDB,
  getDBByTenantId,
  closeDB,
  createOrganizationDatabase,
  getDatabaseName,
  // CRUD operations
  findOne,
  insertOne,
  updateOne,
  deleteOne,
  find,
  normalizeUser,
  // Collection getters
  getUsersCollection,
  getRolesCollection,
  getUserRolesCollection,
  getPermissionsCollection,
  getRolePermissionsCollection,
  getOrganizationsCollection,
  getAdminCreditsCollection,
};
