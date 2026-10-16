import React from 'react';

/**
 * Dynamic ROI Business Summary Component (AgentVise Dark Purple Theme)
 * 
 * Generates an executive narrative strictly from current live data:
 * - Industry
 * - Job Role
 * - Database Salary
 * - Headcount
 * - Automation Percentage
 * - Gross Annual Savings
 * - Implementation Cost
 * - Operating Cost
 * - First-Year Net Benefit
 * - ROI (%)
 * - Payback Period
 */
export const RoiBusinessSummary = ({ results = null, selectedIndustryName = '' }) => {
  if (!results || typeof results !== 'object' || results.gross_annual_savings === undefined) {
    return (
      <div className="roi-card" style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
        <p style={{ fontSize: '14px', fontWeight: '600', color: '#cbd5e1', margin: '0' }}>Run calculation to generate business impact summary.</p>
        <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>An executive analysis will automatically synthesize once valid role and operating parameters are computed.</p>
      </div>
    );
  }

  const {
    industry_name,
    role_name,
    average_monthly_salary,
    headcount,
    automation_percentage,
    gross_annual_savings,
    implementation_cost,
    annual_operating_cost,
    first_year_net_benefit,
    roi_percentage,
    payback_period_months
  } = results;

  const industryLabel = industry_name || selectedIndustryName || 'the target sector';
  const roleLabel = role_name || 'selected role';
  const formattedSalary = `₹${Number(average_monthly_salary || 0).toLocaleString('en-IN')}`;
  const formattedGrossSavings = `₹${Number(gross_annual_savings || 0).toLocaleString('en-IN')}`;
  const formattedNetBenefit = `₹${Number(first_year_net_benefit || 0).toLocaleString('en-IN')}`;
  const formattedImplCost = `₹${Number(implementation_cost || 0).toLocaleString('en-IN')}`;
  const formattedOpCost = `₹${Number(annual_operating_cost || 0).toLocaleString('en-IN')}`;

  const isNetPositive = Number(first_year_net_benefit) > 0;
  const hasImplCost = Number(implementation_cost) > 0;

  return (
    <div className="roi-card roi-hero-card">
      <div className="roi-hero-card-glow"></div>
      <div className="roi-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', position: 'relative', zIndex: 10 }}>
        <div className="roi-card-title-container">
          <span className="roi-card-indicator" style={{ backgroundColor: '#c084fc' }}></span>
          <h4 className="roi-card-title">Dynamic Business Summary</h4>
        </div>
        <span className="roi-badge" style={{ margin: 0 }}>
          Live Analysis
        </span>
      </div>

      {/* Dynamic Narrative Paragraphs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', lineHeight: '1.6', color: '#cbd5e1', position: 'relative', zIndex: 10 }}>
        <p style={{ margin: '0' }}>
          Deploying AI Agents in the <strong style={{ color: '#ffffff', fontWeight: '600' }}>{industryLabel}</strong> sector for the{' '}
          <strong style={{ color: '#ffffff', fontWeight: '600' }}>{roleLabel}</strong> position staffed by{' '}
          <strong style={{ color: '#ffffff', fontWeight: '600' }}>{headcount} employee{headcount > 1 ? 's' : ''}</strong> (with a MySQL benchmark compensation of{' '}
          <strong style={{ color: '#34d399', fontWeight: '600' }}>{formattedSalary}/month</strong> per FTE) yields an estimated automation impact of{' '}
          <strong style={{ color: '#c084fc', fontWeight: '600' }}>{automation_percentage}%</strong>.
        </p>

        <p style={{ margin: '0' }}>
          This operational workload reduction generates <strong style={{ color: '#34d399', fontWeight: '600' }}>{formattedGrossSavings}</strong> in gross annual labor savings. 
          Factoring in an initial implementation setup cost of <strong style={{ color: '#ffffff', fontWeight: '600' }}>{formattedImplCost}</strong> and recurring annual AI operating costs of{' '}
          <strong style={{ color: '#ffffff', fontWeight: '600' }}>{formattedOpCost}</strong>, the business realizes a projected{' '}
          <strong style={{ color: isNetPositive ? '#34d399' : '#fda4af', fontWeight: '700' }}>
            first-year net financial benefit of {formattedNetBenefit}
          </strong>.
        </p>

        <p style={{ margin: '0' }}>
          {hasImplCost ? (
            <>
              This investment delivers an estimated first-year ROI of{' '}
              <strong style={{ color: '#34d399', fontWeight: '700' }}>{roi_percentage !== null ? `${roi_percentage}%` : 'N/A'}</strong>, 
              with full capital payback achieved in{' '}
              <strong style={{ color: '#ffffff', fontWeight: '600' }}>{payback_period_months !== null ? `${payback_period_months} months` : 'N/A'}</strong>.
            </>
          ) : (
            <>
              With zero initial implementation barrier, direct labor savings begin compounding immediately with zero capital payback delay.
            </>
          )}
        </p>
      </div>
    </div>
  );
};

export default RoiBusinessSummary;
