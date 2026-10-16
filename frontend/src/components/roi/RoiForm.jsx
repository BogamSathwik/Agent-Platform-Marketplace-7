import React, { useState, useEffect } from 'react';
import { roiService } from '../../services/roiService';

/**
 * ROI Calculator Input Form (AgentVise Dark Purple Theme)
 */
export const RoiForm = ({ onCalculate, isCalculating = false }) => {
  // Database-driven state
  const [industries, setIndustries] = useState([]);
  const [jobRoles, setJobRoles] = useState([]);
  const [selectedIndustry, setSelectedIndustry] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [monthlySalary, setMonthlySalary] = useState(null); // null represents '--'

  // User-entered inputs (all initialized to empty)
  const [headcount, setHeadcount] = useState('');
  const [automationImpact, setAutomationImpact] = useState('');
  const [implementationCost, setImplementationCost] = useState('');
  const [annualAiOperatingCost, setAnnualAiOperatingCost] = useState('');

  // Async UI states
  const [loadingIndustries, setLoadingIndustries] = useState(false);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [loadingSalary, setLoadingSalary] = useState(false);
  const [formError, setFormError] = useState('');

  // 1. Fetch industries from MySQL on mount
  useEffect(() => {
    const fetchIndustries = async () => {
      try {
        setLoadingIndustries(true);
        const data = await roiService.getIndustries();
        setIndustries(data || []);
      } catch (err) {
        setFormError('Failed to load industries from database: ' + err.message);
      } finally {
        setLoadingIndustries(false);
      }
    };

    fetchIndustries();
  }, []);

  // 2. Fetch job roles from MySQL when selected industry changes
  useEffect(() => {
    setSelectedRole('');
    setMonthlySalary(null);
    setJobRoles([]);
    setFormError('');

    if (!selectedIndustry) {
      return;
    }

    const fetchRoles = async () => {
      try {
        setLoadingRoles(true);
        const roles = await roiService.getJobRoles(selectedIndustry);
        setJobRoles(roles || []);
      } catch (err) {
        setFormError('Failed to load job roles from database: ' + err.message);
      } finally {
        setLoadingRoles(false);
      }
    };

    fetchRoles();
  }, [selectedIndustry]);

  // 3. Handle Job Role selection change -> query MySQL for actual salary
  const handleRoleChange = async (e) => {
    const roleId = e.target.value;
    setSelectedRole(roleId);
    setMonthlySalary(null);
    setFormError('');

    if (!roleId) {
      return;
    }

    try {
      setLoadingSalary(true);
      const foundRole = jobRoles.find((r) => String(r.id) === String(roleId) || r.role_name === roleId);
      
      let salaryValue = foundRole?.average_monthly_salary_inr;
      if (salaryValue === undefined) {
        const details = await roiService.getJobRoleDetails(roleId);
        salaryValue = details?.average_monthly_salary_inr;
      }

      if (salaryValue !== null && salaryValue !== undefined && Number(salaryValue) > 0) {
        setMonthlySalary(Number(salaryValue));
      } else {
        setMonthlySalary('unavailable');
      }
    } catch (err) {
      setMonthlySalary('unavailable');
      setFormError('Error loading salary from database: ' + err.message);
    } finally {
      setLoadingSalary(false);
    }
  };

  // 4. Validate & Submit Real User Inputs
  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!selectedIndustry) {
      setFormError('Please select an Industry Sector.');
      return;
    }

    if (!selectedRole) {
      setFormError('Please select a Manual Job Role.');
      return;
    }

    if (monthlySalary === null || monthlySalary === 'unavailable' || Number(monthlySalary) <= 0) {
      setFormError('Salary information unavailable for this role. Cannot calculate ROI without valid database salary.');
      return;
    }

    if (!headcount || headcount.trim() === '' || Number(headcount) <= 0 || !Number.isInteger(Number(headcount))) {
      setFormError('Please enter a valid Current Headcount (positive whole number).');
      return;
    }

    if (!automationImpact || automationImpact.trim() === '' || Number(automationImpact) <= 0 || Number(automationImpact) > 100) {
      setFormError('Please enter a valid Automation Impact percentage (1 to 100).');
      return;
    }

    onCalculate({
      industry_id: selectedIndustry,
      job_role_id: selectedRole,
      headcount: Number(headcount),
      automation_percentage: Number(automationImpact),
      implementation_cost: implementationCost !== '' ? Number(implementationCost) : 0,
      annual_operating_cost: annualAiOperatingCost !== '' ? Number(annualAiOperatingCost) : 0
    });
  };

  const isSalaryValid = Boolean(monthlySalary && monthlySalary !== 'unavailable' && Number(monthlySalary) > 0);

  return (
    <div className="roi-card">
      <div className="roi-card-header">
        <div className="roi-card-title-container">
          <span className="roi-card-indicator"></span>
          <h3 className="roi-card-title">Configuration</h3>
        </div>
        <p className="roi-card-desc">Configure role benchmarks from MySQL and enter target operating values.</p>
      </div>

      {formError && (
        <div className="roi-error-banner" style={{ marginBottom: '20px' }}>
          <svg style={{ width: '16px', height: '16px', flexShrink: 0 }} fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="roi-form">
        {/* 1. Industry Sector */}
        <div className="roi-field">
          <label className="roi-label">Industry</label>
          <select
            value={selectedIndustry}
            onChange={(e) => setSelectedIndustry(e.target.value)}
            disabled={loadingIndustries}
            className="roi-select"
          >
            <option value="" className="bg-slate-900 text-slate-400">Select Industry</option>
            {loadingIndustries ? (
              <option value="" disabled className="bg-slate-900">Loading industries from database...</option>
            ) : industries.length === 0 ? (
              <option value="" disabled className="bg-slate-900">No industry data available.</option>
            ) : (
              industries.map((ind) => (
                <option key={ind.id || ind.name} value={ind.id || ind.name} className="bg-slate-900 text-white">
                  {ind.name}
                </option>
              ))
            )}
          </select>
        </div>

        {/* 2. Manual Job Role */}
        <div className="roi-field">
          <label className="roi-label">Job Role</label>
          <select
            value={selectedRole}
            onChange={handleRoleChange}
            disabled={!selectedIndustry || loadingRoles || jobRoles.length === 0}
            className="roi-select"
          >
            <option value="" className="bg-slate-900 text-slate-400">Select Job Role</option>
            {!selectedIndustry ? (
              <option value="" disabled className="bg-slate-900">Select Industry first</option>
            ) : loadingRoles ? (
              <option value="" disabled className="bg-slate-900">Loading job roles...</option>
            ) : jobRoles.length === 0 ? (
              <option value="" disabled className="bg-slate-900">No job roles available for this industry.</option>
            ) : (
              jobRoles.map((role) => (
                <option key={role.id || role.role_name} value={role.id || role.role_name} className="bg-slate-900 text-white">
                  {role.role_name}
                </option>
              ))
            )}
          </select>
        </div>

        {/* 3. Average Monthly Salary Display */}
        <div className="roi-field">
          <label className="roi-label">Salary</label>
          {loadingSalary ? (
            <div className="roi-salary-badge">
              <span className="roi-spinner"></span>
              <span className="roi-salary-badge-label">Fetching database salary...</span>
            </div>
          ) : isSalaryValid ? (
            <div className="roi-salary-badge">
              <span className="roi-salary-badge-label">Database Benchmark</span>
              <span className="roi-salary-badge-val">
                ₹{Number(monthlySalary).toLocaleString('en-IN')} / month
              </span>
            </div>
          ) : monthlySalary === 'unavailable' ? (
            <div className="roi-error-banner" style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fcd34d' }}>
              Salary information unavailable for this role.
            </div>
          ) : (
            <div className="roi-salary-empty">
              --
            </div>
          )}
        </div>

        {/* 4. Current Headcount */}
        <div className="roi-field">
          <label className="roi-label">Headcount</label>
          <input
            type="number"
            min="1"
            step="1"
            value={headcount}
            onChange={(e) => setHeadcount(e.target.value)}
            className="roi-input"
            placeholder="Enter Headcount"
            required
          />
        </div>

        {/* 5. Automation Impact (%) */}
        <div className="roi-field">
          <label className="roi-label">Automation %</label>
          <input
            type="number"
            min="1"
            max="100"
            step="1"
            value={automationImpact}
            onChange={(e) => setAutomationImpact(e.target.value)}
            className="roi-input"
            placeholder="Enter Automation Impact"
            required
          />
        </div>

        {/* 6. Implementation Cost */}
        <div className="roi-field">
          <label className="roi-label">Implementation Cost (₹)</label>
          <input
            type="number"
            min="0"
            step="1000"
            value={implementationCost}
            onChange={(e) => setImplementationCost(e.target.value)}
            className="roi-input"
            placeholder="Enter Amount"
          />
        </div>

        {/* 7. Operating Cost */}
        <div className="roi-field">
          <label className="roi-label">Operating Cost (₹/yr)</label>
          <input
            type="number"
            min="0"
            step="1000"
            value={annualAiOperatingCost}
            onChange={(e) => setAnnualAiOperatingCost(e.target.value)}
            className="roi-input"
            placeholder="Enter Amount"
          />
        </div>

        {/* Submit Button */}
        <div style={{ paddingTop: '12px' }}>
          <button
            type="submit"
            disabled={isCalculating || !selectedIndustry || !selectedRole || !isSalaryValid || !headcount || !automationImpact}
            className="roi-btn-primary"
          >
            {isCalculating ? (
              <>
                <span className="roi-spinner"></span>
                <span>Calculating ROI...</span>
              </>
            ) : (
              <span>Calculate ROI</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RoiForm;
