// MySQL Database Module
// Re-export all functions from mysql.js for backward compatibility
export {
  connectDB,
  getDB,
  closeDB,
  createOrganizationDatabase,
  getLoginDB,
  getDatabaseName,
  getUsersCollection,
  getRolesCollection,
  getUserRolesCollection,
  getPermissionsCollection,
  getRolePermissionsCollection,
  getOrganizationsCollection,
  getAdminCreditsCollection,
  getLoginUsersCollection
} from './mysql.js';
