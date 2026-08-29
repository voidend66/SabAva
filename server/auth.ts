import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb, queryOne } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sabava_rpi_secure_key_8087_2026';

export interface AuthUser {
  id: string;
  username: string;
  full_name: string;
  role: 'admin' | 'user';
  avatar?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function generateToken(user: AuthUser): string {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      avatar: user.avatar
    },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export async function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = undefined;
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
    const db = await getDb();
    const user = queryOne<AuthUser>(db, 'SELECT id, username, full_name, role, avatar FROM users WHERE id = ?', [decoded.id]);
    if (user) {
      req.user = user;
    }
  } catch (err) {
    // Token invalid or expired
    req.user = undefined;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'دسترسی غیرمجاز: این بخش فقط مخصوص مدیر سیستم صباآوا است.' });
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری خود شوید.' });
  }
  next();
}
