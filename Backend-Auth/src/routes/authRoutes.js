import express from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import { login, signup, getUserInfo, refreshAccessToken, logout } from '../services/authService.js';
import { config } from '../config/index.js';
import { getUserSessions, revokeSessionBySessionId, updateSessionXSRFToken } from '../services/sessionService.js';
import {
  getDashboardStats,
  toggleUserStatus,
  getAllOrganizations,
  getCreditsOverview,
  rechargeOrganizationCredits,
  addAdminToOrganization
} from '../services/superadminService.js';
import { createOrganizationWithAdmin } from '../services/organizationService.js';
import { authenticateJWT, requireSuperAdmin } from '../middleware/authMiddleware.js';
import { getRolesCollection } from '../db/index.js';
import { findOne } from '../db/mysql.js';
import { generateXSRFToken, validateXSRFToken } from '../utils/xsrfToken.js';
const router = express.Router();
/**
 * @swagger
 * /auth/signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     security: []
 *     parameters:
 *       - in: header
 *         name: x-tenant-id
 *         schema:
 *           type: string
 *         required: false
 *         description: Tenant ID where the user should be registered
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SignupRequest'
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateUserResponse'
 *       400:
 *         description: Validation error or user already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/signup',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Email must be valid'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const tenantId = req.headers['x-tenant-id'] || 'default';
      const { name, email, password } = req.body;
      const user = await signup(name, email, password, tenantId);
      res.status(201).json({
        message: 'User created successfully',
        user: user
      });
    } catch (error) {
      res.status(400).json({ error: error.message || 'Signup failed' });
    }
  }
);
/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     security:
 *       - tenantHeader: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         headers:
 *           Set-Cookie:
 *             description: Session cookies (refresh_token, XSRF-TOKEN)
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/login',
  [
    body('username').isEmail().withMessage('Username must be a valid email'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const tenantId = req.headers['x-tenant-id'] || req.tenantId || 'superadmin';
      const { username, password } = req.body;
      const deviceInfo = {
        ip: req.headers['x-forwarded-for'] || req.ip || 'unknown',
        userAgent: req.headers['user-agent'] || 'unknown',
      };
      const result = await login(username, password, tenantId, deviceInfo);
      const xsrfToken = generateXSRFToken();
      await updateSessionXSRFToken(result.sessionId, xsrfToken);
      const baseCookieOptions = {
        path: '/',
        secure: false,
        sameSite: 'lax',
      };
      res.cookie('refresh_token', result.refreshToken, {
        ...baseCookieOptions,
        httpOnly: true,
        maxAge: config.jwt.refreshTokenExpires * 1000,
      });
      res.cookie('XSRF-TOKEN', xsrfToken, {
        ...baseCookieOptions,
        httpOnly: false,
        maxAge: config.jwt.refreshTokenExpires * 1000,
      });
      res.json({
        message: 'Login Successful',
        accessToken: result.accessToken
      });
    } catch (error) {
      res.status(401).json({ error: error.message || 'Authentication failed' });
    }
  }
);
/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user info
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: header
 *         name: x-refresh-token
 *         schema:
 *           type: string
 *         required: false
 *         description: Optional refresh token to get extended user info
 *     responses:
 *       200:
 *         description: User info retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserInfo'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/me', authenticateJWT, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const refreshToken = req.headers['x-refresh-token'] || req.body.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }
    const userInfo = await getUserInfo(refreshToken, tenantId);
    res.json(userInfo);
  } catch (error) {
    res.status(401).json({ error: error.message || 'Unauthorized' });
  }
});
/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     tags: [Authentication]
 *     security:
 *       - xsrfToken: []
 *     parameters:
 *       - in: header
 *         name: x-tenant-id
 *         schema:
 *           type: string
 *         required: false
 *         description: Tenant ID for the refresh request
 *       - in: header
 *         name: x-refresh-token
 *         schema:
 *           type: string
 *         required: false
 *         description: Refresh token (if not in cookie)
 *       - in: header
 *         name: x-csrf-token
 *         schema:
 *           type: string
 *         required: true
 *         description: XSRF token (get from XSRF-TOKEN cookie)
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Token refreshed successfully
 *                 accessToken:
 *                   type: string
 *       401:
 *         description: Token refresh failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Invalid XSRF token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/refresh', async (req, res) => {
  try {
    let refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      refreshToken = req.body.refreshToken || req.headers['x-refresh-token'];
    }
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }
    const xsrfTokenCookie = req.cookies?.['XSRF-TOKEN'];
    const xsrfTokenHeader = req.headers['x-csrf-token'] || req.headers['X-CSRF-Token'];
    if (!xsrfTokenCookie || !xsrfTokenHeader) {
      return res.status(403).json({ error: 'XSRF token required' });
    }
    if (!validateXSRFToken(xsrfTokenCookie, xsrfTokenHeader)) {
      return res.status(403).json({ error: 'Invalid XSRF token' });
    }
    const deviceInfo = {
      ip: req.headers['x-forwarded-for'] || req.ip || 'unknown',
      userAgent: req.headers['user-agent'] || 'unknown',
    };
    const result = await refreshAccessToken(refreshToken, deviceInfo);
    res.json({
      message: 'Token refreshed successfully',
      accessToken: result.accessToken
    });
  } catch (error) {
    res.status(401).json({ error: error.message || 'Token refresh failed' });
  }
});
/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Logout successful
 *       500:
 *         description: Logout failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/logout', authenticateJWT, async (req, res) => {
  try {
    const refreshToken = req.body.refreshToken || req.headers['x-refresh-token'] || req.cookies?.refresh_token;
    if (refreshToken) {
      await logout(refreshToken);
    }
    const baseCookieOptions = {
      path: '/',
      secure: false,
      sameSite: 'lax',
    };
    res.clearCookie('refresh_token', {
      ...baseCookieOptions,
      httpOnly: true,
    });
    res.clearCookie('access_token', {
      ...baseCookieOptions,
      httpOnly: false,
    });
    res.clearCookie('XSRF-TOKEN', {
      ...baseCookieOptions,
      httpOnly: false,
    });
    res.clearCookie('refresh', {
      ...baseCookieOptions,
      httpOnly: true,
    });
    res.json({ message: 'Logout successful' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
});
router.get('/admin/sessions', authenticateJWT, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ error: 'userId query parameter required' });
    }
    const sessions = await getUserSessions(userId, tenantId);
    res.json({ sessions });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to get sessions' });
  }
});
router.post('/admin/revoke-session', authenticateJWT, async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }
    const revoked = await revokeSessionBySessionId(sessionId, tenantId);
    if (revoked) {
      res.json({ message: 'Session revoked successfully' });
    } else {
      res.status(404).json({ error: 'Session not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to revoke session' });
  }
});
/**
 * @swagger
 * /auth/superadmin/users/{userId}/toggle-status:
 *   post:
 *     summary: Toggle user activation status (Superadmin only)
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isActive
 *             properties:
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Status updated successfully
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Server error
 */
router.post('/superadmin/users/:userId/toggle-status', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { organizationId } = req.query;
    const { isActive } = req.body;
    if (!organizationId) {
      return res.status(400).json({ error: 'organizationId is required' });
    }
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive (boolean) is required in request body' });
    }
    const result = await toggleUserStatus(userId, organizationId, isActive);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to toggle user status' });
  }
});

/**
 * @swagger
 * /auth/superadmin/dashboard-stats:
 *   get:
 *     summary: Get superadmin dashboard statistics
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Server error
 */
router.get('/superadmin/dashboard-stats', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const stats = await getDashboardStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to fetch dashboard stats' });
  }
});

/**
 * @swagger
 * /auth/superadmin/organizations:
 *   get:
 *     summary: List all organizations (Superadmin only)
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of organizations
 *       403:
 *         description: Forbidden
 */
router.get('/superadmin/organizations', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const organizations = await getAllOrganizations();
    res.json(organizations);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to fetch organizations' });
  }
});

/**
 * @swagger
 * /auth/superadmin/organizations:
 *   post:
 *     summary: Create new organization with admin (Superadmin only)
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationName
 *               - email
 *             properties:
 *               organizationName:
 *                 type: string
 *               email:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *     responses:
 *       201:
 *         description: Organization created successfully
 *       403:
 *         description: Forbidden
 */
router.post('/superadmin/organizations', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const { organizationName, email, phoneNumber } = req.body;
    const result = await createOrganizationWithAdmin(organizationName, email, phoneNumber);
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to create organization' });
  }
});

/**
 * @swagger
 * /auth/superadmin/credits:
 *   get:
 *     summary: View all organization credit balances (Superadmin only)
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Credit overview
 *       403:
 *         description: Forbidden
 */
router.get('/superadmin/credits', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const credits = await getCreditsOverview();
    res.json(credits);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to fetch credits' });
  }
});

/**
 * @swagger
 * /auth/superadmin/credits/recharge:
 *   post:
 *     summary: Recharge credits for an organization (Superadmin only)
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationId
 *               - credits
 *             properties:
 *               organizationId:
 *                 type: string
 *               credits:
 *                 type: number
 *     responses:
 *       200:
 *         description: Credits recharged successfully
 *       403:
 *         description: Forbidden
 */
router.post('/superadmin/credits/recharge', authenticateJWT, requireSuperAdmin, async (req, res) => {
  try {
    const { organizationId, credits } = req.body;
    const result = await rechargeOrganizationCredits(organizationId, credits);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to recharge credits' });
  }
});

/**
 * @swagger
 * /auth/superadmin/admins:
 *   post:
 *     summary: Add new admin user to an organization (Superadmin only)
 *     tags: [Superadmin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationId
 *               - name
 *               - email
 *             properties:
 *               organizationId:
 *                 type: string
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *     responses:
 *       201:
 *         description: Admin added successfully
 *       400:
 *         description: Validation error or user already exists
 *       403:
 *         description: Forbidden
 */
router.post('/superadmin/admins',
  authenticateJWT,
  requireSuperAdmin,
  [
    body('organizationId').notEmpty().withMessage('organizationId is required'),
    body('name').notEmpty().withMessage('name is required'),
    body('email').isEmail().withMessage('email must be valid'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { organizationId, name, email, phoneNumber } = req.body;
      const result = await addAdminToOrganization(organizationId, name, email, phoneNumber);
      res.status(201).json(result);
    } catch (error) {
      res.status(error.message.includes('already exists') ? 400 : 500).json({
        error: error.message || 'Failed to add admin'
      });
    }
  }
);
export default router;