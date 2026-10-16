const express = require('express');
const router = express.Router();
const roiController = require('../controllers/roiController');
const roiValidator = require('../validators/roiValidator');

/**
 * ROI Calculator API Routes
 */

// 1. Fetch industries/categories from database
router.get('/industries', (req, res) => roiController.getIndustries(req, res));

// 2. Fetch job roles for selected category / industry (?category_id=... or ?industry_id=...)
router.get('/job-roles', (req, res) => roiController.getJobRoles(req, res));
router.get('/roles', (req, res) => roiController.getJobRoles(req, res));

// 3. Fetch specific job role by ID
router.get('/job-role/:id', (req, res) => roiController.getJobRoleDetails(req, res));
router.get('/job-roles/:roleId', (req, res) => roiController.getJobRoleDetails(req, res));

// 4. Fetch automation percentage and AI agent details for a job role
router.get('/job-role/:id/automation', (req, res) => roiController.getRoleAutomation(req, res));
router.get('/job-roles/:roleId/automation', (req, res) => roiController.getRoleAutomation(req, res));

// 5. Execute dynamic ROI calculation
router.post(
  '/calculate',
  (req, res, next) => roiValidator.validateCalculationInput(req, res, next),
  (req, res) => roiController.calculateRoi(req, res)
);

// 6. Save calculated ROI assessment to database
router.post(
  '/save',
  (req, res, next) => roiValidator.validateSaveInput(req, res, next),
  (req, res) => roiController.saveAssessment(req, res)
);

// 7. Retrieve assessments for opportunity / deal
router.get('/opportunities/:opportunityId', (req, res) => roiController.getOpportunityAssessments(req, res));

module.exports = router;
