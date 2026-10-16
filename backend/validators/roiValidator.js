/**
 * Validation middleware & utility for ROI Calculator inputs
 */
class RoiValidator {
  /**
   * Validate calculation request payload
   */
  validateCalculationInput(req, res, next) {
    const {
      job_role_id,
      roleId,
      headcount,
      automation_percentage,
      automationPercentage,
      implementation_cost,
      implementationCost,
      annual_operating_cost,
      annualAiCost,
      annualOperatingCost
    } = req.body;

    const errors = [];

    // Job Role validation
    const targetRoleId = job_role_id || roleId;
    if (!targetRoleId) {
      errors.push('job_role_id is required to fetch salary from MySQL database.');
    }

    // Headcount validation
    if (headcount === undefined || headcount === null || headcount === '') {
      errors.push('Headcount is required.');
    } else {
      const numHeadcount = Number(headcount);
      if (isNaN(numHeadcount) || !Number.isInteger(numHeadcount) || numHeadcount <= 0) {
        errors.push('Headcount must be a positive integer greater than zero.');
      }
    }

    // Automation percentage validation
    const autoVal = automation_percentage !== undefined ? automation_percentage : automationPercentage;
    if (autoVal === undefined || autoVal === null || autoVal === '') {
      errors.push('Automation percentage is required.');
    } else {
      const numAuto = Number(autoVal);
      if (isNaN(numAuto) || numAuto <= 0 || numAuto > 100) {
        errors.push('Automation percentage must be a number between 1 and 100.');
      }
    }

    // Implementation cost validation (optional)
    const implVal = implementation_cost !== undefined ? implementation_cost : implementationCost;
    if (implVal !== undefined && implVal !== null && implVal !== '') {
      const numCost = Number(implVal);
      if (isNaN(numCost) || numCost < 0) {
        errors.push('Implementation cost must be a non-negative number.');
      }
    }

    // Annual Operating AI cost validation (optional)
    const opVal = annual_operating_cost !== undefined ? annual_operating_cost : (annualAiCost !== undefined ? annualAiCost : annualOperatingCost);
    if (opVal !== undefined && opVal !== null && opVal !== '') {
      const numAiCost = Number(opVal);
      if (isNaN(numAiCost) || numAiCost < 0) {
        errors.push('Annual AI operating cost must be a non-negative number.');
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    next();
  }

  /**
   * Validate request for saving ROI assessment
   */
  validateSaveInput(req, res, next) {
    const { headcount, monthly_salary, monthly_savings, annual_gross_savings } = req.body;
    const errors = [];

    if (!headcount || Number(headcount) <= 0) {
      errors.push('Valid headcount is required to save assessment.');
    }
    if (!monthly_salary || Number(monthly_salary) <= 0) {
      errors.push('Valid monthly salary is required to save assessment.');
    }
    if (monthly_savings === undefined || Number(monthly_savings) < 0) {
      errors.push('Valid calculated monthly savings value is required.');
    }
    if (annual_gross_savings === undefined || Number(annual_gross_savings) < 0) {
      errors.push('Valid calculated annual savings value is required.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed for saving assessment',
        errors
      });
    }

    next();
  }
}

module.exports = new RoiValidator();
