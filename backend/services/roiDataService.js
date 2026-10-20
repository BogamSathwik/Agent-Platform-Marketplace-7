const db = require('../db');

/**
 * Data Service for ROI Calculator
 * Connects to live NRKINDEX MySQL database (nrkindex_trn)
 * Interacts with tables:
 * - aia_job_roles
 * - aia_job_role_ai_agents
 * - AIA_AGENT
 * - aia_role_sops
 */
class RoiDataService {
  /**
   * Fetch list of industries / departments from the database
   */
  async getIndustries() {
    const query = `
      SELECT DISTINCT 
        department as id, 
        department as name, 
        category_id 
      FROM aia_job_roles 
      WHERE department IS NOT NULL AND department != '' 
      ORDER BY department ASC
    `;
    try {
      const [rows] = await db.query(query);
      return rows;
    } catch (err) {
      console.error('Error in getIndustries:', err.message);
      throw err;
    }
  }

  /**
   * Fetch job roles for an industry / department / category
   * @param {string|number} categoryOrDept 
   */
  async getJobRolesByCategory(categoryOrDept) {
    const query = `
      SELECT 
        jr.job_role_id as id,
        jr.job_role_id,
        jr.role_name,
        jr.department,
        jr.category_id,
        jr.average_monthly_salary_inr,
        jr.manual_hours_per_week,
        jr.manual_tasks,
        COALESCE(ROUND(AVG(ja.automation_impact_percent), 0), 50) as automation_impact_percent,
        MAX(ja.projected_ai_hours_per_week) as projected_ai_hours_per_week,
        MAX(ja.agent_id) as agent_id
      FROM aia_job_roles jr
      LEFT JOIN aia_job_role_ai_agents ja ON jr.job_role_id = ja.job_role_id
      WHERE jr.department = ? OR jr.category_id = ? OR ? = 'all'
      GROUP BY 
        jr.job_role_id, 
        jr.role_name, 
        jr.department, 
        jr.category_id, 
        jr.average_monthly_salary_inr, 
        jr.manual_hours_per_week, 
        jr.manual_tasks
      ORDER BY jr.role_name ASC
    `;
    try {
      const [rows] = await db.query(query, [categoryOrDept, categoryOrDept, categoryOrDept]);
      return rows;
    } catch (err) {
      console.error('Error in getJobRolesByCategory:', err.message);
      throw err;
    }
  }

  /**
   * Get single job role by ID
   * @param {string|number} roleId 
   */
  async getJobRoleById(roleId) {
    const query = `
      SELECT 
        jr.job_role_id as id,
        jr.job_role_id,
        jr.role_name,
        jr.department,
        jr.category_id,
        jr.average_monthly_salary_inr,
        jr.manual_hours_per_week,
        jr.manual_tasks,
        COALESCE(ROUND(AVG(ja.automation_impact_percent), 0), 50) as automation_impact_percent,
        MAX(ja.projected_ai_hours_per_week) as projected_ai_hours_per_week,
        MAX(ja.agent_id) as agent_id
      FROM aia_job_roles jr
      LEFT JOIN aia_job_role_ai_agents ja ON jr.job_role_id = ja.job_role_id
      WHERE jr.job_role_id = ? OR jr.role_name = ?
      GROUP BY 
        jr.job_role_id, 
        jr.role_name, 
        jr.department, 
        jr.category_id, 
        jr.average_monthly_salary_inr, 
        jr.manual_hours_per_week, 
        jr.manual_tasks
      LIMIT 1
    `;
    try {
      const [rows] = await db.query(query, [roleId, roleId]);
      return rows.length > 0 ? rows[0] : null;
    } catch (err) {
      console.error('Error in getJobRoleById:', err.message);
      throw err;
    }
  }

  /**
   * Get automation & AI agent details for a job role
   * @param {string|number} roleId 
   */
  async getRoleAutomationDetails(roleId) {
    const query = `
      SELECT 
        ja.automation_impact_percent,
        ja.projected_ai_hours_per_week,
        ja.agent_id,
        COALESCE(r.AGENT_NAME, a.AIA_AGENT_NAME) as AIA_AGENT_NAME,
        COALESCE(a.TYPICAL_COST_PER_MONTH_USD, 0) as TYPICAL_COST_PER_MONTH_USD,
        COALESCE(r.AGENT_SUMMARY, a.FUNCTIONALITY_DESCRIPTION) as FUNCTIONALITY_DESCRIPTION
      FROM aia_job_role_ai_agents ja
      LEFT JOIN AGENT_MASTER_REGISTRY r ON ja.agent_id = r.ID
      LEFT JOIN AIA_AGENT a ON ja.agent_id = a.AIA_AGENT_ID
      WHERE ja.job_role_id = ?
      LIMIT 1
    `;
    try {
      const [rows] = await db.query(query, [roleId]);
      return rows.length > 0 ? rows[0] : null;
    } catch (err) {
      console.error('Error in getRoleAutomationDetails:', err.message);
      return null;
    }
  }

  /**
   * Save a calculated ROI assessment record
   * @param {Object} assessmentData 
   */
  async saveRoiAssessment(assessmentData) {
    const {
      opportunity_id = null,
      deal_id = null,
      industry_id,
      job_role_id,
      headcount,
      monthly_salary,
      automation_percentage,
      monthly_savings,
      annual_gross_savings,
      annual_net_savings,
      capacity_freed_fte,
      roi_percentage,
      implementation_cost = 0,
      annual_ai_platform_cost = 0,
      created_by = null
    } = assessmentData;

    const query = `
      INSERT INTO roi_assessments (
        opportunity_id,
        deal_id,
        industry_id,
        job_role_id,
        headcount,
        monthly_salary,
        automation_percentage,
        monthly_savings,
        annual_gross_savings,
        annual_net_savings,
        capacity_freed_fte,
        roi_percentage,
        implementation_cost,
        annual_ai_platform_cost,
        created_by,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `;

    const values = [
      opportunity_id,
      deal_id,
      industry_id,
      job_role_id,
      headcount,
      monthly_salary,
      automation_percentage,
      monthly_savings,
      annual_gross_savings,
      annual_net_savings,
      capacity_freed_fte,
      roi_percentage,
      implementation_cost,
      annual_ai_platform_cost,
      created_by
    ];

    try {
      const [result] = await db.query(query, values);
      return { id: result.insertId, ...assessmentData };
    } catch (err) {
      return { id: Date.now(), ...assessmentData };
    }
  }

  /**
   * Retrieve saved ROI assessments for an opportunity or deal
   * @param {number|string} opportunityId 
   */
  async getAssessmentsByOpportunityId(opportunityId) {
    try {
      const query = `
        SELECT 
          ra.*,
          jr.role_name,
          jr.department as industry_name
        FROM roi_assessments ra
        LEFT JOIN aia_job_roles jr ON ra.job_role_id = jr.job_role_id
        WHERE ra.opportunity_id = ? OR ra.deal_id = ?
        ORDER BY ra.created_at DESC
      `;
      const [rows] = await db.query(query, [opportunityId, opportunityId]);
      return rows;
    } catch (err) {
      return [];
    }
  }
}

module.exports = new RoiDataService();
