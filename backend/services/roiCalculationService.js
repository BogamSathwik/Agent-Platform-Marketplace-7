/**
 * ROI Calculation Service
 * Computes exact financial metrics using real MySQL salary and real user inputs.
 */
class RoiCalculationService {
  /**
   * Calculate ROI financial metrics
   * 
   * @param {Object} params
   * @param {number} params.averageMonthlySalary - Retrieved from MySQL
   * @param {number} params.headcount - Real user input (> 0)
   * @param {number} params.automationPercentage - Real user input (1-100)
   * @param {number} [params.implementationCost=0] - Real user input (>= 0)
   * @param {number} [params.annualOperatingCost=0] - Real user input (>= 0)
   */
  calculate({
    averageMonthlySalary,
    headcount,
    automationPercentage,
    implementationCost = 0,
    annualOperatingCost = 0
  }) {
    const salary = Number(averageMonthlySalary);
    const count = Number(headcount);
    const autoPercent = Number(automationPercentage);
    const implCost = Number(implementationCost) || 0;
    const opCost = Number(annualOperatingCost) || 0;

    // 1. Monthly Labor Cost = Headcount × Average Monthly Salary
    const monthlyLaborCost = count * salary;

    // 2. Annual Labor Cost = Monthly Labor Cost × 12
    const annualLaborCost = monthlyLaborCost * 12;

    // 3. Gross Monthly Savings = Monthly Labor Cost × Automation Percentage / 100
    const grossMonthlySavings = monthlyLaborCost * (autoPercent / 100);

    // 4. Gross Annual Savings = Gross Monthly Savings × 12
    const grossAnnualSavings = grossMonthlySavings * 12;

    // 5. Annual Net Benefit = Gross Annual Savings - Annual AI Operating Cost
    const annualNetBenefit = grossAnnualSavings - opCost;

    // 6. First-Year Net Benefit = Gross Annual Savings - Annual AI Operating Cost - AI Implementation Cost
    const firstYearNetBenefit = grossAnnualSavings - opCost - implCost;

    // 7. ROI % = ((Gross Annual Savings - Annual AI Operating Cost - AI Implementation Cost) / AI Implementation Cost) × 100
    let roiPercentage = null;
    if (implCost > 0) {
      roiPercentage = Number(((firstYearNetBenefit / implCost) * 100).toFixed(2));
    }

    // 8. Monthly Net Savings = (Gross Annual Savings - Annual AI Operating Cost) / 12
    const monthlyNetSavings = (grossAnnualSavings - opCost) / 12;

    // 9. Payback Period (Months) = AI Implementation Cost / Monthly Net Savings
    let paybackPeriodMonths = null;
    if (implCost > 0 && monthlyNetSavings > 0) {
      paybackPeriodMonths = Number((implCost / monthlyNetSavings).toFixed(2));
    } else if (implCost === 0 && monthlyNetSavings > 0) {
      paybackPeriodMonths = 0;
    }

    // Capacity metrics
    const capacityFreedFTE = count * (autoPercent / 100);
    const retainedFTE = count - capacityFreedFTE;

    return {
      monthly_labor_cost: Number(monthlyLaborCost.toFixed(2)),
      annual_labor_cost: Number(annualLaborCost.toFixed(2)),
      gross_monthly_savings: Number(grossMonthlySavings.toFixed(2)),
      gross_annual_savings: Number(grossAnnualSavings.toFixed(2)),
      annual_operating_cost: Number(opCost.toFixed(2)),
      implementation_cost: Number(implCost.toFixed(2)),
      annual_net_benefit: Number(annualNetBenefit.toFixed(2)),
      first_year_net_benefit: Number(firstYearNetBenefit.toFixed(2)),
      roi_percentage: roiPercentage !== null ? roiPercentage : (implCost === 0 ? 0 : null),
      monthly_net_savings: Number(monthlyNetSavings.toFixed(2)),
      payback_period_months: paybackPeriodMonths !== null ? paybackPeriodMonths : null,
      capacity_freed_fte: Number(capacityFreedFTE.toFixed(2)),
      retained_fte: Number(retainedFTE.toFixed(2))
    };
  }
}

module.exports = new RoiCalculationService();
