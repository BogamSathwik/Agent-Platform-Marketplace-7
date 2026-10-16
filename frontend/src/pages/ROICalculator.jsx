import React, { useState } from 'react';
import RoiForm from '../components/roi/RoiForm';
import RoiResults from '../components/roi/RoiResults';
import { roiService } from '../services/roiService';
import '../components/roi/roi.css';

/**
 * Main ROI Calculator Page (AgentVise Dark Purple Theme)
 * 
 * Layout:
 * Top Grid: [ Configuration ] (Left) vs [ Estimated Annual Savings & Metrics ] (Right)
 * Followed by: ROI Breakdown, Charts, Dynamic Business Summary
 */
export const ROICalculator = ({ opportunityId = null }) => {
  const [calculationResults, setCalculationResults] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [error, setError] = useState('');

  const handleCalculate = async (formPayload) => {
    try {
      setIsCalculating(true);
      setError('');
      setCalculationResults(null);

      const response = await roiService.calculateRoi({
        industry_id: formPayload.industry_id,
        job_role_id: formPayload.job_role_id,
        headcount: formPayload.headcount,
        automation_percentage: formPayload.automation_percentage,
        implementation_cost: formPayload.implementation_cost,
        annual_operating_cost: formPayload.annual_operating_cost
      });

      setCalculationResults(response);
    } catch (err) {
      setError(err.message || 'Error occurred while calculating ROI');
      setCalculationResults(null);
    } finally {
      setIsCalculating(false);
    }
  };

  return (
    <div className="roi-container">
      {/* Background ambient glowing gradients */}
      <div className="roi-ambient-glow-1"></div>
      <div className="roi-ambient-glow-2"></div>

      <div className="roi-content">
        {/* Header Section */}
        <div className="roi-header">
          <span className="roi-badge">
            AgentVise Platform
          </span>
          <h1 className="roi-title">
            AI ROI Calculator
          </h1>
          <p className="roi-subtitle">
            Quantify labor savings, headcount efficiency, and capital returns for AI workforce automation.
          </p>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="roi-error-banner">
            <svg style={{ width: '20px', height: '20px', flexShrink: 0 }} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Main 2-Column Responsive Grid */}
        <div className="roi-grid">
          {/* Left Column: [ Configuration ] */}
          <div>
            <RoiForm onCalculate={handleCalculate} isCalculating={isCalculating} />
          </div>

          {/* Right Column: [ Results & Analytics ] */}
          <div>
            {isCalculating ? (
              <div className="roi-card roi-loading-card">
                <div className="roi-spinner-large"></div>
                <div>
                  <h4 className="roi-card-title">Computing ROI Impact...</h4>
                  <p className="roi-card-desc">Retrieving salary benchmarks from MySQL and running mathematical models</p>
                </div>
              </div>
            ) : (
              <RoiResults results={calculationResults} opportunityId={opportunityId} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ROICalculator;
