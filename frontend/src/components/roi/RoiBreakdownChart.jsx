import React from 'react';

/**
 * Dynamic ROI Charts Component (AgentVise Dark Purple Theme)
 * 
 * Renders 3 analytical charts using live API response data:
 * 1. Annual Labor Cost vs Gross Annual Savings
 * 2. AI Implementation Cost vs First-Year Net Benefit
 * 3. Cost vs Savings Overview
 */
export const RoiBreakdownChart = ({ results = null }) => {
  const hasData = Boolean(results && typeof results === 'object' && results.annual_labor_cost !== undefined);

  if (!hasData) {
    return (
      <div className="roi-card" style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
        <div style={{ width: '40px', height: '40px', margin: '0 auto 12px auto', color: 'rgba(168, 85, 247, 0.6)' }}>
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <p style={{ fontSize: '14px', fontWeight: '600', color: '#cbd5e1', margin: '0' }}>Calculate ROI to view analysis.</p>
        <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0 0' }}>Interactive visual charts will generate automatically upon calculation.</p>
      </div>
    );
  }

  const {
    annual_labor_cost = 0,
    gross_annual_savings = 0,
    implementation_cost = 0,
    annual_operating_cost = 0,
    first_year_net_benefit = 0
  } = results;

  // Chart 1: Annual Labor Cost vs Gross Annual Savings
  const maxChart1 = Math.max(annual_labor_cost, gross_annual_savings, 1);
  const laborCostPercent = Math.min(100, Math.round((annual_labor_cost / maxChart1) * 100));
  const savingsPercent = Math.min(100, Math.round((gross_annual_savings / maxChart1) * 100));

  // Chart 2: AI Implementation Cost vs First-Year Net Benefit
  const maxChart2 = Math.max(implementation_cost, first_year_net_benefit, 1);
  const implCostPercent = Math.min(100, Math.round((implementation_cost / maxChart2) * 100));
  const netBenefitPercent = Math.min(100, Math.round((first_year_net_benefit / maxChart2) * 100));

  // Chart 3: Total Year 1 AI Cost vs Gross Savings vs Net Benefit
  const totalCost = implementation_cost + annual_operating_cost;
  const maxChart3 = Math.max(totalCost, gross_annual_savings, first_year_net_benefit, 1);
  const totalCostPercent = Math.min(100, Math.round((totalCost / maxChart3) * 100));
  const chart3GrossPercent = Math.min(100, Math.round((gross_annual_savings / maxChart3) * 100));
  const chart3NetPercent = Math.min(100, Math.round((first_year_net_benefit / maxChart3) * 100));

  return (
    <div className="roi-card" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div className="roi-card-header" style={{ paddingBottom: '12px', marginBottom: '0px' }}>
        <div className="roi-card-title-container">
          <span className="roi-card-indicator"></span>
          <h4 className="roi-card-title">Dynamic Financial Analysis Charts</h4>
        </div>
        <p className="roi-card-desc">Live visual comparisons rendered from active calculation parameters.</p>
      </div>

      {/* Chart 1: Annual Labor Cost vs Gross Annual Savings */}
      <div className="roi-chart-bar-container">
        <h5 style={{ fontSize: '12px', fontWeight: '700', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px 0' }}>
          1. Annual Labor Cost vs Gross Annual Savings
        </h5>
        <div className="roi-chart-item">
          <div className="roi-chart-row-flex">
            <span style={{ color: '#94a3b8' }}>Annual Labor Cost (Baseline)</span>
            <span style={{ fontWeight: '600', color: '#e2e8f0' }}>₹{annual_labor_cost.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill gray" style={{ width: `${laborCostPercent}%` }} />
          </div>
        </div>

        <div className="roi-chart-item" style={{ marginTop: '4px' }}>
          <div className="roi-chart-row-flex">
            <span style={{ color: '#34d399', fontWeight: '600' }}>Gross Annual Savings</span>
            <span style={{ fontWeight: '700', color: '#6be6b4' }}>₹{gross_annual_savings.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill green" style={{ width: `${savingsPercent}%` }} />
          </div>
        </div>
      </div>

      {/* Chart 2: AI Implementation Cost vs First-Year Net Benefit */}
      <div className="roi-chart-bar-container" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '20px' }}>
        <h5 style={{ fontSize: '12px', fontWeight: '700', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px 0' }}>
          2. AI Implementation Cost vs First-Year Net Benefit
        </h5>
        <div className="roi-chart-item">
          <div className="roi-chart-row-flex">
            <span style={{ color: '#94a3b8' }}>AI Implementation Cost</span>
            <span style={{ fontWeight: '600', color: '#e2e8f0' }}>₹{implementation_cost.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill amber" style={{ width: `${implCostPercent}%` }} />
          </div>
        </div>

        <div className="roi-chart-item" style={{ marginTop: '4px' }}>
          <div className="roi-chart-row-flex">
            <span style={{ color: '#c084fc', fontWeight: '600' }}>First-Year Net Benefit</span>
            <span style={{ fontWeight: '700', color: '#d8b4fe' }}>₹{first_year_net_benefit.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill purple" style={{ width: `${netBenefitPercent}%` }} />
          </div>
        </div>
      </div>

      {/* Chart 3: Cost vs Savings Comparison */}
      <div className="roi-chart-bar-container" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '20px' }}>
        <h5 style={{ fontSize: '12px', fontWeight: '700', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px 0' }}>
          3. Cost vs Savings Overview
        </h5>
        <div className="roi-chart-item">
          <div className="roi-chart-row-flex">
            <span style={{ color: '#94a3b8' }}>Total AI Investment (Impl. + Operating)</span>
            <span style={{ fontWeight: '600', color: '#e2e8f0' }}>₹{totalCost.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill rose" style={{ width: `${totalCostPercent}%` }} />
          </div>
        </div>

        <div className="roi-chart-item" style={{ marginTop: '4px' }}>
          <div className="roi-chart-row-flex">
            <span style={{ color: '#34d399', fontWeight: '600' }}>Gross Annual Savings</span>
            <span style={{ fontWeight: '700', color: '#6be6b4' }}>₹{gross_annual_savings.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill green" style={{ width: `${chart3GrossPercent}%` }} />
          </div>
        </div>

        <div className="roi-chart-item" style={{ marginTop: '4px' }}>
          <div className="roi-chart-row-flex">
            <span style={{ color: '#818cf8', fontWeight: '600' }}>Net Benefit</span>
            <span style={{ fontWeight: '700', color: '#a5b4fc' }}>₹{first_year_net_benefit.toLocaleString('en-IN')}</span>
          </div>
          <div className="roi-chart-track">
            <div className="roi-chart-fill purple" style={{ width: `${chart3NetPercent}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoiBreakdownChart;
