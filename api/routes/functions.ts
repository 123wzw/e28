import { Router } from 'express';
import { mockFunctions, getFunctionByName } from '../mockData';

const router = Router();

router.get('/', (req, res) => {
  res.json({ data: mockFunctions });
});

router.get('/:name', (req, res) => {
  const func = getFunctionByName(req.params.name);
  if (!func) {
    return res.status(404).json({ error: 'Function not found' });
  }
  res.json({ data: func });
});

export default router;
