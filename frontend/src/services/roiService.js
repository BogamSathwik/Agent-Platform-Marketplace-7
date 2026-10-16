import API_BASE_URL from '../config/api';

/**
 * Frontend API Service for ROI Calculator
 * Connects directly to backend endpoints using standard fetch API.
 */
const ROI_API_BASE = `${API_BASE_URL}/api/roi`;

export const roiService = {
  /**
   * Fetch list of industries from backend
   */
  async getIndustries() {
    const response = await fetch(`${ROI_API_BASE}/industries`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Failed to load industries');
    }
    return result.data || [];
  },

  /**
   * Fetch job roles for a given industry from MySQL
   * @param {string|number} industryId 
   */
  async getJobRoles(industryId) {
    const response = await fetch(`${ROI_API_BASE}/job-roles?industry_id=${encodeURIComponent(industryId)}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Failed to load job roles from database');
    }
    return result.data || [];
  },

  /**
   * Fetch details & benchmark salary for a specific role from MySQL
   * @param {string|number} roleId 
   */
  async getJobRoleDetails(roleId) {
    const response = await fetch(`${ROI_API_BASE}/job-roles/${encodeURIComponent(roleId)}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Failed to load role details from database');
    }
    return result.data;
  },

  /**
   * Fetch specific salary benchmark for a role from MySQL
   * @param {string|number} roleId 
   */
  async getJobRoleSalary(roleId) {
    const details = await this.getJobRoleDetails(roleId);
    return details ? details.average_monthly_salary_inr : null;
  },

  /**
   * Calculate ROI based on user inputs and benchmark data
   * @param {Object} payload 
   */
  async calculateRoi(payload) {
    const response = await fetch(`${ROI_API_BASE}/calculate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) {
      const errorMsg = result.errors ? result.errors.join(', ') : (result.message || 'Calculation failed');
      throw new Error(errorMsg);
    }
    return result.data;
  },

  /**
   * Save ROI assessment linked to an opportunity or deal
   * @param {Object} assessmentData 
   */
  async saveAssessment(assessmentData) {
    const response = await fetch(`${ROI_API_BASE}/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      },
      body: JSON.stringify(assessmentData)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Failed to save ROI assessment');
    }
    return result.data;
  },

  /**
   * Fetch previous assessments for an opportunity
   * @param {string|number} opportunityId 
   */
  async getOpportunityAssessments(opportunityId) {
    const response = await fetch(`${ROI_API_BASE}/opportunities/${encodeURIComponent(opportunityId)}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
      }
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || 'Failed to load opportunity assessments');
    }
    return result.data || [];
  }
};
