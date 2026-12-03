import { Request, Response } from 'express';
import { AdminService } from '../services/AdminService';

export class AdminController {
  static async listUsers(req: Request, res: Response) {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : '';
      const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
      const offset = Math.max(Number(req.query.offset) || 0, 0);

      const result = await AdminService.listUsers({ search, limit, offset });
      res.json(result);
    } catch (error) {
      console.error('[admin:listUsers]', error);
      res.status(500).json({ error: 'Could not load users.' });
    }
  }

  static async getStats(_req: Request, res: Response) {
    try {
      const stats = await AdminService.getStats();
      res.json(stats);
    } catch (error) {
      console.error('[admin:getStats]', error);
      res.status(500).json({ error: 'Could not load stats.' });
    }
  }

  static async updateUser(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { role, banned, bannedReason } = req.body;

      // Validate
      if (role !== undefined && !['user', 'admin'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
      }
      if (banned !== undefined && typeof banned !== 'boolean') {
        return res.status(400).json({ error: 'banned must be boolean' });
      }
      if (role === undefined && banned === undefined) {
        return res.status(400).json({ error: 'Nothing to update' });
      }

      // Apply changes in order — role first, then ban state
      if (role !== undefined) {
        await AdminService.setRole(id, req.userId!, role);
      }
      if (banned !== undefined) {
        await AdminService.setBanned(id, req.userId!, banned, bannedReason);
      }

      res.json({ message: 'User updated' });
    } catch (error) {
      const message = (error as Error).message;
      const status = message.includes('not found') ? 404 : 400;
      res.status(status).json({ error: message });
    }
  }

  static async deleteUser(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const result = await AdminService.deleteUser(id, req.userId!);
      res.json(result);
    } catch (error) {
      const message = (error as Error).message;
      const status = message.includes('not found') ? 404 : 400;
      res.status(status).json({ error: message });
    }
  }
}