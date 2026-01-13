import {
  getOrganizationsCollection,
  getUsersCollection,
  getRolesCollection,
  getUserRolesCollection
} from '../db/index.js';
import { find, findOne, updateOne, insertOne } from '../db/mysql.js';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { getOrganizationContext } from '../utils/organizationResolver.js';

/**
 * Get all admins across all organizations
 * Returns complete admin data from all organization databases
 */
export async function getAllAdmins() {
  try {
    const organizationsCollection = await getOrganizationsCollection();
    const orgConnection = await organizationsCollection.pool.getConnection();
    let organizations = [];
    try {
      const [rows] = await orgConnection.execute(
        'SELECT organizationId, name FROM `organizations` WHERE organizationId NOT IN (?)',
        ['superadmin']
      );
      organizations = rows;
    } finally {
      orgConnection.release();
    }

    const allAdmins = [];

    // Include Superadmin tenant separately
    await collectAdminsForOrganization({
      organizationId: 'superadmin',
      organizationName: 'Super Admin',
    }, allAdmins);

    // Iterate through each organization
    for (const org of organizations) {
      try {
        await collectAdminsForOrganization({
          organizationId: org.organizationId,
          organizationName: org.name,
        }, allAdmins);
      } catch (error) {
        console.error(`Error fetching admins for organization ${org.organizationId}:`, error);
      }
    }

    return allAdmins;
  } catch (error) {
    console.error('Error fetching all admins:', error);
    throw error;
  }
}

async function collectAdminsForOrganization(org, allAdmins) {
  const organizationId = org.organizationId;
  const organizationName = org.organizationName;

  try {
    const usersCollection = await getUsersCollection(organizationId);
    const rolesCollection = await getRolesCollection(organizationId);
    const userRolesCollection = await getUserRolesCollection(organizationId);

    // Find ADMIN or SUPER_ADMIN role
    const roles = await find(rolesCollection, {});
    const targetRole = roles.find(r => r.name === 'ADMIN' || r.name === 'SUPER_ADMIN');
    if (!targetRole) {
      return;
    }

    // Find all users with this role
    const userRoles = await find(userRolesCollection, { role_id: targetRole.id });
    const adminUserIds = userRoles.map(ur => ur.user_id);

    if (adminUserIds.length === 0) {
      return;
    }

    // Fetch admin users
    for (const userId of adminUserIds) {
      const user = await findOne(usersCollection, { id: userId });
      if (user) {
        allAdmins.push({
          id: user.id,
          username: user.username,
          name: user.name,
          email: user.email,
          phoneNumber: user.phone_number,
          status: user.status,
          role: 'ADMIN',
          organizationId,
          organizationName,
          tenantId: organizationId,
          createdAt: user.created_at,
          updatedAt: user.updated_at
        });
      }
    }
  } catch (error) {
    console.error(`Error collecting admins for ${organizationId}:`, error);
    throw error;
  }
}

/**
 * Get dashboard statistics for superadmin
 */
export async function getDashboardStats() {
  try {
    const organizationsCollection = await getOrganizationsCollection();
    const orgConnection = await organizationsCollection.pool.getConnection();
    try {
      // 1. Total Users (SUPERADMIN_USER)
      let totalUsers = 0;
      try {
        const superadminUsers = await getUsersCollection('superadmin');
        const allUsers = await find(superadminUsers, { user_type: 'SUPERADMIN_USER' });
        totalUsers = allUsers ? allUsers.length : 0;
      } catch (error) {
        console.error('Error counting superadmin users:', error);
      }

      // 2. Active Admins (B2B)
      let activeAdmins = 0;
      const [orgRows] = await orgConnection.execute(
        'SELECT organizationId, is_active, status FROM `organizations` WHERE organizationId NOT IN (?) AND is_active = TRUE',
        ['superadmin']
      );

      for (const orgRow of orgRows) {
        try {
          const usersCollection = await getUsersCollection(orgRow.organizationId);
          const rolesCollection = await getRolesCollection(orgRow.organizationId);
          const userRolesCollection = await getUserRolesCollection(orgRow.organizationId);

          const roles = await find(rolesCollection, {});
          const targetRole = roles.find(r => r.name === 'ADMIN' || r.name === 'SUPER_ADMIN');
          if (targetRole) {
            const userRoles = await find(userRolesCollection, { role_id: targetRole.id });
            if (userRoles && userRoles.length > 0) {
              const adminUser = await findOne(usersCollection, { id: userRoles[0].user_id });
              const userStatus = adminUser?.status || orgRow.status;
              const isActive = userStatus && userStatus.toLowerCase() === 'active';

              if (isActive && adminUser) {
                const userType = adminUser.user_type || adminUser.userType;
                if (userType !== 'SUPERADMIN_USER') {
                  activeAdmins += 1;
                }
              }
            }
          }
        } catch (error) {
          console.error(`Error counting admins for ${orgRow.organizationId}:`, error);
        }
      }

      // 3. Credits Sold
      let creditsSold = 0;
      try {
        const { getAdminCreditsCollection } = await import('../db/index.js');
        const adminCreditsCollection = await getAdminCreditsCollection();
        const [creditRows] = await adminCreditsCollection.pool.execute(
          'SELECT SUM(total_credits) as total FROM `admin_credits`'
        );
        creditsSold = creditRows[0]?.total || 0;
      } catch (error) {
        console.error('Error calculating total credits:', error);
      }

      return {
        totalUsers,
        activeAdmins,
        creditsSold
      };
    } finally {
      orgConnection.release();
    }
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw error;
  }
}

/**
 * Get overview of credits for all organizations
 */
export async function getCreditsOverview() {
  try {
    const { getAdminCreditsCollection } = await import('../db/index.js');
    const adminCreditsCollection = await getAdminCreditsCollection();
    const [rows] = await adminCreditsCollection.pool.execute(
      'SELECT * FROM `admin_credits` order by last_updated desc'
    );
    return rows;
  } catch (error) {
    console.error('Error fetching credits overview:', error);
    throw error;
  }
}

/**
 * Recharge credits for an organization
 */
export async function rechargeOrganizationCredits(organizationId, credits) {
  try {
    const { getAdminCreditsCollection } = await import('../db/index.js');
    const adminCreditsCollection = await getAdminCreditsCollection();

    // Check if record exists
    const existing = await findOne(adminCreditsCollection, { organization_id: organizationId });

    if (existing) {
      const newTotal = parseFloat(existing.total_credits) + parseFloat(credits);
      const newRemaining = parseFloat(existing.remaining_credits) + parseFloat(credits);

      await updateOne(
        adminCreditsCollection,
        { organization_id: organizationId },
        {
          total_credits: newTotal,
          remaining_credits: newRemaining,
          last_updated: new Date()
        }
      );
    } else {
      await insertOne(adminCreditsCollection, {
        id: uuidv4(),
        organization_id: organizationId,
        total_credits: credits,
        used_credits: 0,
        remaining_credits: credits,
        last_updated: new Date()
      });
    }

    return { message: 'Credits recharged successfully', organizationId, added: credits };
  } catch (error) {
    console.error('Error recharging credits:', error);
    throw error;
  }
}

/**
 * Get all organizations for superadmin
 */
export async function getAllOrganizations() {
  try {
    const organizationsCollection = await getOrganizationsCollection();
    const [rows] = await organizationsCollection.pool.execute(
      'SELECT * FROM `organizations` WHERE organizationId != ? ORDER BY createdAt DESC',
      ['superadmin']
    );
    return rows;
  } catch (error) {
    console.error('Error fetching all organizations:', error);
    throw error;
  }
}

/**
 * Toggle user status (activate/deactivate)
 */
export async function toggleUserStatus(userId, organizationId, isActive) {
  try {
    const usersCollection = await getUsersCollection(organizationId);
    const organizationsCollection = await getOrganizationsCollection();

    // 1. Get User
    const user = await findOne(usersCollection, { id: userId });
    if (!user) {
      throw new Error('User not found');
    }

    // 2. Determine new status
    const newStatus = isActive ? 'active' : 'inactive';

    // 3. Update User
    await updateOne(
      usersCollection,
      { id: userId },
      {
        status: newStatus,
        updated_at: new Date()
      }
    );

    // 4. Get and Update Organization (if not superadmin)
    let organization = null;
    try {
      const orgConnection = await organizationsCollection.pool.getConnection();
      try {
        const [orgRows] = await orgConnection.execute(
          'SELECT * FROM `organizations` WHERE organizationId = ?',
          [organizationId]
        );
        organization = orgRows.length > 0 ? orgRows[0] : null;

        if (organizationId !== 'superadmin' && organization) {
          const isActiveDbValue = isActive ? 1 : 0;
          await orgConnection.execute(
            'UPDATE `organizations` SET is_active = ?, updated_at = ? WHERE organizationId = ?',
            [isActiveDbValue, new Date(), organizationId]
          );
          // Re-fetch updated org
          const [updatedRows] = await orgConnection.execute(
            'SELECT * FROM `organizations` WHERE organizationId = ?',
            [organizationId]
          );
          organization = updatedRows.length > 0 ? updatedRows[0] : null;
        }
      } finally {
        orgConnection.release();
      }
    } catch (error) {
      console.error(`Error updating organization status for ${organizationId}:`, error);
    }

    const adminPayload = {
      id: organization?.id || null,
      organizationId,
      company: organization?.name || '',
      email: organization?.email || '',
      phoneNumber: organization?.phoneNumber || '',
      status: newStatus,
      userId: userId,
      isActive: isActive,
      isSubscribed: organization?.is_subscribed ? Boolean(organization.is_subscribed) : false,
      createdAt: organization?.createdAt || organization?.created_at || null,
      updatedAt: new Date().toISOString(),
    };

    return {
      message: `User ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`,
      admin: adminPayload,
      credits: null,
      payment: null
    };
  } catch (error) {
    console.error('Error toggling user status:', error);
    throw error;
  }
}

/**
 * Add a new admin user to a specific organization (Superadmin only)
 */
export async function addAdminToOrganization(organizationId, name, email, phoneNumber = '') {
  try {
    // 1. Resolve organization context
    const context = await getOrganizationContext(organizationId);
    const dbKey = context.organizationId; // Use UUID for database operations

    const usersCollection = await getUsersCollection(dbKey);
    const rolesCollection = await getRolesCollection(dbKey);
    const userRolesCollection = await getUserRolesCollection(dbKey);

    // 2. Check if user already exists in this organization
    const existingUser = await findOne(usersCollection, { email });
    if (existingUser) {
      throw new Error(`User with email ${email} already exists in this organization`);
    }

    // 3. Find/Ensure ADMIN role exists
    const roles = await find(rolesCollection, {});
    let adminRole = roles.find(r => r.name === 'ADMIN');

    if (!adminRole) {
      // Create ADMIN role if it doesn't exist (safety fallback)
      const roleDoc = {
        name: 'ADMIN',
        scope_type: 'CLIENT_DEFINED',
        description: 'Admin role for organization',
        status: 'Active',
        meta: JSON.stringify({
          permissions: {},
          permissionIds: [],
          permissionLabels: []
        }),
        created_at: new Date(),
        updated_at: new Date()
      };
      const result = await insertOne(rolesCollection, roleDoc);
      adminRole = { id: result.insertId, name: 'ADMIN' };
    }

    // 4. Create admin user
    const defaultPassword = 'Admin@123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    // Generate username from email
    const username = email.split('@')[0].substring(0, 20);

    const userDoc = {
      username,
      name,
      email,
      phone_number: phoneNumber,
      password_hash: passwordHash,
      user_type: 'ADMIN',
      status: 'active',
      token_version: 1,
      failed_login_attempts: 0,
      created_at: new Date(),
      updated_at: new Date()
    };

    const userResult = await insertOne(usersCollection, userDoc);
    const userId = userResult.insertId;

    // 5. Assign ADMIN role
    await insertOne(userRolesCollection, {
      user_id: userId,
      role_id: adminRole.id,
      client_id: null,
      vendor_id: null,
      assigned_at: new Date(),
      created_at: new Date()
    });

    return {
      message: 'Admin added successfully',
      user: {
        id: userId,
        username,
        name,
        email,
        phoneNumber,
        role: 'ADMIN',
        password: defaultPassword, // Return default password to superadmin
        organizationId: context.organizationId,
        organizationName: context.name
      }
    };
  } catch (error) {
    console.error(`Error adding admin to organization ${organizationId}:`, error);
    throw error;
  }
}
