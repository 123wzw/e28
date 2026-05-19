import { Router } from 'express';
import { getDashboardStats } from '../mockData';

const router = Router();

router.get('/', (req, res) => {
  const stats = getDashboardStats();
  res.json({ data: stats });
});

export default router;
