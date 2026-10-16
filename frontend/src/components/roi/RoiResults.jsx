import React, { useState } from 'react';
import { roiService } from '../../services/roiService';
import RoiBreakdownChart from './RoiBreakdownChart';
import RoiBusinessSummary from './RoiBusinessSummary';

/**
 * ROI Results Component (AgentVise Dark Purple Theme)
 * 
 * Layout:
 * [ Estimated Annual Savings ] (Hero Card)
 * [ Monthly Savings ] | [ Automation Impact ] | [ ROI ] | [ Payback Period ] (2x2 Grid)
 * [ First-Year Net Benefit ] (Hero Card)
 * 
 * Followed by:
 * - ROI Breakdown Table
 * - Dynamic Charts
 * - Dynamic Business Summary
 * - Save Assessment
 */
export const RoiResults = ({ results = null, opportunityId = null, onSaved = null }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  const hasData = Boolean(results && typeof results === 'object' && results.gross_annual_savings !== undefined);

  // Currency & percentage formatting helpers (show '--' before calculation)
  const formatCurrency = (val) => {
    if (!hasData || val === undefined || val === null) return '--';
    return `₹${Number(val).toLocaleString('en-IN')}`;
  };

  const formatPercentage = (val) => {
    if (!hasData || val === undefined || val === null) return '--';
    return `${Number(val)}%`;
  };

  const formatPayback = (val) => {
    if (!hasData || val === undefined || val === null) return '--';
    if (Number(val) === 0) return 'Immediate';
    return `${Number(val)} Months`;
  };

  const handleSaveAssessment = async () => {
    if (!hasData) return;
    try {
      setIsSaving(true);
      setSaveError('');
      setSaveSuccess(false);

      await roiService.saveAssessment({
        opportunity_id: opportunityId,
        monthly_labor_cost: results.monthly_labor_cost,
        annual_labor_cost: results.annual_labor_cost,
        monthly_savings: results.gross_monthly_savings,
        annual_gross_savings: results.gross_annual_savings,
        annual_net_savings: results.first_year_net_benefit,
        roi_percentage: results.roi_percentage,
        implementation_cost: results.implementation_cost,
        annual_ai_platform_cost: results.annual_operating_cost
      });

      setSaveSuccess(true);
      if (onSaved) onSaved();
    } catch (err) {
      setSaveError('Failed to save assessment: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="roi-results-container">
      {/* 1. TOP HERO CARD: Estimated Annual Savings */}
      <div className="roi-card roi-hero-card">
        <div className="roi-hero-card-glow"></div>
        <div className="roi-hero-flex" style={{ position: 'relative', zIndex: 10 }}>
          <div>
            <span className="roi-hero-title">
              Estimated Annual Savings
            </span>
            <div className="roi-hero-value">
              {formatCurrency(results?.gross_annual_savings)}
            </div>
            <p className="roi-hero-sub">Direct labor expenditure eliminated per year</p>
          </div>

          <div className="roi-hero-side">
            <span className="roi-hero-side-label">Monthly Gross</span>
            <span className="roi-hero-side-val">
              {formatCurrency(results?.gross_monthly_savings)}
            </span>
          </div>
        </div>
      </div>

      {/* 2. 2x2 GRID OF KEY INDICATORS */}
      <div className="roi-metrics-grid">
        {/* Monthly Savings */}
        <div className="roi-metric-card">
          <div className="roi-metric-header">
            <span className="roi-metric-label">Monthly Savings</span>
          </div>
          <p className="roi-metric-val">{formatCurrency(results?.gross_monthly_savings)}</p>
          <span className="roi-metric-sub green">Recurring monthly savings</span>
        </div>

        {/* Automation Impact */}
        <div className="roi-metric-card">
          <div className="roi-metric-header">
            <span className="roi-metric-label">Automation Impact</span>
          </div>
          <p className="roi-metric-val purple">{formatPercentage(results?.automation_percentage)}</p>
          <span className="roi-metric-sub purple">Workload automated by AI</span>
        </div>

        {/* ROI */}
        <div className="roi-metric-card">
          <div className="roi-metric-header">
            <span className="roi-metric-label">ROI (%)</span>
          </div>
          <p className="roi-metric-val highlight">{formatPercentage(results?.roi_percentage)}</p>
          <span className="roi-metric-sub">First-year return multiplier</span>
        </div>

        {/* Payback Period */}
        <div className="roi-metric-card">
          <div className="roi-metric-header">
            <span className="roi-metric-label">Payback Period</span>
          </div>
          <p className="roi-metric-val indigo">{formatPayback(results?.payback_period_months)}</p>
          <span className="roi-metric-sub">Capital recovery timeline</span>
        </div>
      </div>

      {/* 3. HERO CARD: First-Year Net Benefit */}
      <div className="roi-card roi-hero-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ position: 'relative', zIndex: 10 }}>
          <span className="roi-hero-title" style={{ color: '#d8b4fe' }}>
            First-Year Net Benefit
          </span>
          <div className="roi-hero-value" style={{ fontSize: '28px', color: '#34d399' }}>
            {formatCurrency(results?.first_year_net_benefit)}
          </div>
          <p className="roi-hero-sub">Net profit after implementation and first-year operating cost</p>
        </div>

        <div className="roi-hero-side" style={{ minWidth: '160px' }}>
          <span className="roi-hero-side-label" style={{ fontSize: '11px' }}>Annual AI Operating Cost</span>
          <span className="roi-hero-side-val" style={{ fontSize: '16px', color: '#e2e8f0' }}>{formatCurrency(results?.annual_operating_cost)}</span>
        </div>
      </div>

      {/* 4. ROI BREAKDOWN TABLE */}
      <div className="roi-card">
        <div className="roi-card-header" style={{ marginBottom: '12px' }}>
          <div className="roi-card-title-container">
            <span className="roi-card-indicator"></span>
            <h4 className="roi-card-title">ROI Breakdown</h4>
          </div>
        </div>
        <div className="roi-table-divider">
          <div className="roi-table-row">
            <span className="roi-table-row-label">Current Annual Labor Cost</span>
            <span className="roi-table-row-val">{formatCurrency(results?.annual_labor_cost)}</span>
          </div>
          <div className="roi-table-row">
            <span className="roi-table-row-label" style={{ color: '#34d399' }}>Gross Annual Savings</span>
            <span className="roi-table-row-val savings">{formatCurrency(results?.gross_annual_savings)}</span>
          </div>
          <div className="roi-table-row">
            <span className="roi-table-row-label">AI Implementation Cost</span>
            <span className="roi-table-row-val">{formatCurrency(results?.implementation_cost)}</span>
          </div>
          <div className="roi-table-row">
            <span className="roi-table-row-label">Annual AI Operating Cost</span>
            <span className="roi-table-row-val">{formatCurrency(results?.annual_operating_cost)}</span>
          </div>
          <div className="roi-table-total-row">
            <span className="roi-table-total-label">First-Year Net Benefit</span>
            <span className="roi-table-total-val">{formatCurrency(results?.first_year_net_benefit)}</span>
          </div>
        </div>
      </div>

      {/* 5. DYNAMIC CHARTS */}
      <RoiBreakdownChart results={results} />

      {/* 6. DYNAMIC BUSINESS SUMMARY */}
      <RoiBusinessSummary results={results} />

      {/* 7. SAVE ASSESSMENT BAR */}
      {hasData && (
        <div className="roi-card">
          <div className="roi-save-bar">
            <div>
              <h5 className="roi-save-title">Save Assessment to Pipeline</h5>
              <p className="roi-save-desc">Record this calculation for deal proposals and opportunity tracking.</p>
            </div>

            <div className="roi-save-actions">
              {saveSuccess && <span className="roi-save-status success">Saved to Database!</span>}
              {saveError && <span className="roi-save-status error">{saveError}</span>}
              <button
                onClick={handleSaveAssessment}
                disabled={isSaving}
                className="roi-btn-save"
              >
                {isSaving ? 'Saving...' : 'Save Assessment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoiResults;
