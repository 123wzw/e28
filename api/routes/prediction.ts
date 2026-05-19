import { Router, Request, Response } from 'express';
import { coldStartPredictor } from '../services/coldStartPredictor';
import { mockFunctions } from '../mockData.js';

const router = Router();

coldStartPredictor.updateFunctionStats(mockFunctions);

router.get('/predictions', (req: Request, res: Response) => {
  try {
    const predictions = coldStartPredictor.predictAllFunctions();
    res.json({
      status: 'success',
      data: predictions,
      metadata: {
        totalFunctions: predictions.length,
        highRisk: predictions.filter(p => p.riskLevel === 'high').length,
        mediumRisk: predictions.filter(p => p.riskLevel === 'medium').length,
        lowRisk: predictions.filter(p => p.riskLevel === 'low').length
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate predictions'
    });
  }
});

router.get('/predictions/:functionName', (req: Request, res: Response) => {
  try {
    const { functionName } = req.params;
    const prediction = coldStartPredictor.predictForFunction(functionName);
    
    res.json({
      status: 'success',
      data: prediction
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate prediction'
    });
  }
});

router.get('/strategies', (req: Request, res: Response) => {
  try {
    const strategies = coldStartPredictor.generateAllStrategies();
    
    res.json({
      status: 'success',
      data: strategies,
      metadata: {
        totalStrategies: strategies.length,
        critical: strategies.filter(s => s.strategy.priority === 'critical').length,
        high: strategies.filter(s => s.strategy.priority === 'high').length,
        medium: strategies.filter(s => s.strategy.priority === 'medium').length
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate warmup strategies'
    });
  }
});

router.get('/strategies/:functionName', (req: Request, res: Response) => {
  try {
    const { functionName } = req.params;
    const prediction = coldStartPredictor.predictForFunction(functionName);
    const strategy = coldStartPredictor.generateWarmupStrategy(prediction);
    const comparison = coldStartPredictor.generateOptimizationComparison(prediction, strategy);
    
    res.json({
      status: 'success',
      data: {
        prediction,
        strategy,
        comparison
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate strategy'
    });
  }
});

router.get('/comparison/:functionName', (req: Request, res: Response) => {
  try {
    const { functionName } = req.params;
    const prediction = coldStartPredictor.predictForFunction(functionName);
    const strategy = coldStartPredictor.generateWarmupStrategy(prediction);
    const comparison = coldStartPredictor.generateOptimizationComparison(prediction, strategy);
    
    res.json({
      status: 'success',
      data: comparison
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate comparison'
    });
  }
});

router.get('/summary', (req: Request, res: Response) => {
  try {
    const strategies = coldStartPredictor.generateAllStrategies();
    
    const totalCost = strategies.reduce((sum, s) => sum + s.strategy.estimatedCostPerMonth, 0);
    const avgColdStartReduction = strategies.reduce((sum, s) => sum + s.strategy.estimatedColdStartReduction, 0) / strategies.length;
    const totalColdStartsAvoided = strategies.reduce((sum, s) => sum + s.comparison.before.coldStartsPerDay - s.comparison.after.coldStartsPerDay, 0);
    
    res.json({
      status: 'success',
      data: {
        totalFunctions: strategies.length,
        criticalPriority: strategies.filter(s => s.strategy.priority === 'critical').length,
        highPriority: strategies.filter(s => s.strategy.priority === 'high').length,
        estimatedTotalCostPerMonth: Math.round(totalCost * 100) / 100,
        averageColdStartReduction: Math.round(avgColdStartReduction * 1000) / 10,
        totalDailyColdStartsAvoided: Math.round(totalColdStartsAvoided)
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate summary'
    });
  }
});

export default router;
