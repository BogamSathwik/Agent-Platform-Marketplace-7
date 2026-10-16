const roiDataService = require('../services/roiDataService');
const roiCalculationService = require('../services/roiCalculationService');

/**
 * Controller for ROI Calculator API
 */
class RoiController {
  /**
   * GET /api/roi/industries
   * Retrieves distinct industries/categories from MySQL
   */
  async getIndustries(req, res) {
    try {
      const industries = await roiDataService.getIndustries();
      return res.status(200).json({
        success: true,
        data: industries
      });
    } catch (error) {
      console.error('Error fetching industries:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve industries from database.',
        error: error.message
      });
    }
  }

  /**
   * GET /api/roi/job-roles?category_id=... or ?industry_id=...
   * Retrieves job roles and benchmark salaries for the selected category/industry from MySQL
   */
  async getJobRoles(req, res) {
    try {
      const categoryId = req.query.category_id || req.query.industry_id || req.query.industryId;
      if (!categoryId) {
        return res.status(400).json({
          success: false,
          message: 'category_id or industry_id query parameter is required.'
        });
      }

      const roles = await roiDataService.getJobRolesByCategory(categoryId);
      return res.status(200).json({
        success: true,
        data: roles
      });
    } catch (error) {
      console.error('Error fetching job roles:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve job roles from database.',
        error: error.message
      });
    }
  }

  /**
   * GET /api/roi/job-role/:id or /job-roles/:id
   * Retrieves complete role information including average monthly salary
   */
  async getJobRoleDetails(req, res) {
    try {
      const roleId = req.params.id || req.params.roleId;
      const role = await roiDataService.getJobRoleById(roleId);

      if (!role) {
        return res.status(404).json({
          success: false,
          message: `Job role with ID ${roleId} not found.`
        });
      }

      return res.status(200).json({
        success: true,
        data: role
      });
    } catch (error) {
      console.error('Error fetching role details:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve role details from database.',
        error: error.message
      });
    }
  }

  /**
   * GET /api/roi/job-role/:id/automation or /job-roles/:id/automation
   * Retrieves automation impact percentage and AI agent details
   */
  async getRoleAutomation(req, res) {
    try {
      const roleId = req.params.id || req.params.roleId;
      const automationData = await roiDataService.getRoleAutomationDetails(roleId);

      return res.status(200).json({
        success: true,
        data: automationData || {
          automation_impact_percent: 50,
          projected_ai_hours_per_week: null,
          agent_id: null
        }
      });
    } catch (error) {
      console.error('Error fetching automation details:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve automation details.',
        error: error.message
      });
    }
  }

  /**
   * POST /api/roi/calculate
   * Dynamic ROI calculation
   */
  async calculateRoi(req, res) {
    try {
      const {
        industry_id,
        job_role_id,
        roleId,
        headcount,
        automation_percentage,
        automationPercentage,
        implementation_cost = 0,
        implementationCost = 0,
        annual_operating_cost = 0,
        annualAiCost = 0,
        annualOperatingCost = 0
      } = req.body;

      const targetRoleId = job_role_id || roleId;
      if (!targetRoleId) {
        return res.status(400).json({
          success: false,
          message: 'job_role_id is required.'
        });
      }

      const roleRecord = await roiDataService.getJobRoleById(targetRoleId);
      let averageMonthlySalary = roleRecord?.average_monthly_salary_inr || req.body.average_monthly_salary;

      if (!averageMonthlySalary || Number(averageMonthlySalary) <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Salary information unavailable in database for this role. Cannot calculate ROI.'
        });
      }

      const parsedHeadcount = Number(headcount);
      const parsedAutomation = Number(automation_percentage !== undefined ? automation_percentage : automationPercentage);
      const parsedImplCost = Number(implementation_cost !== undefined ? implementation_cost : implementationCost) || 0;
      const parsedOpCost = Number(annual_operating_cost !== undefined ? annual_operating_cost : (annualAiCost || annualOperatingCost || 0)) || 0;

      if (!parsedHeadcount || parsedHeadcount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'headcount must be a positive number.'
        });
      }

      if (isNaN(parsedAutomation) || parsedAutomation <= 0 || parsedAutomation > 100) {
        return res.status(400).json({
          success: false,
          message: 'automation_percentage must be between 1 and 100.'
        });
      }

      const calculation = roiCalculationService.calculate({
        averageMonthlySalary: Number(averageMonthlySalary),
        headcount: parsedHeadcount,
        automationPercentage: parsedAutomation,
        implementationCost: parsedImplCost,
        annualOperatingCost: parsedOpCost
      });

      return res.status(200).json({
        success: true,
        data: {
          industry_name: roleRecord?.category_id || industry_id,
          role_name: roleRecord?.role_name || targetRoleId,
          average_monthly_salary: Number(averageMonthlySalary),
          headcount: parsedHeadcount,
          automation_percentage: parsedAutomation,
          monthly_labor_cost: calculation.monthly_labor_cost,
          annual_labor_cost: calculation.annual_labor_cost,
          gross_monthly_savings: calculation.gross_monthly_savings,
          gross_annual_savings: calculation.gross_annual_savings,
          annual_operating_cost: calculation.annual_operating_cost,
          implementation_cost: calculation.implementation_cost,
          first_year_net_benefit: calculation.first_year_net_benefit,
          annual_net_benefit: calculation.annual_net_benefit,
          roi_percentage: calculation.roi_percentage,
          monthly_net_savings: calculation.monthly_net_savings,
          payback_period_months: calculation.payback_period_months
        }
      });
    } catch (error) {
      console.error('Error in calculateRoi API:', error.message);
      return res.status(500).json({
        success: false,
        message: 'ROI calculation failed.',
        error: error.message
      });
    }
  }

  /**
   * POST /api/roi/save
   */
  async saveAssessment(req, res) {
    try {
      const saved = await roiDataService.saveRoiAssessment(req.body);
      return res.status(201).json({
        success: true,
        message: 'ROI assessment successfully saved.',
        data: saved
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to save ROI assessment to database.',
        error: error.message
      });
    }
  }

  /**
   * GET /api/roi/opportunities/:opportunityId
   */
  async getOpportunityAssessments(req, res) {
    try {
      const { opportunityId } = req.params;
      const assessments = await roiDataService.getAssessmentsByOpportunityId(opportunityId);
      return res.status(200).json({
        success: true,
        data: assessments
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve saved assessments for opportunity.',
        error: error.message
      });
    }
  }
}

module.exports = new RoiController();
