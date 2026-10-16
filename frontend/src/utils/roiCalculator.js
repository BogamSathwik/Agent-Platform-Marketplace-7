/**
 * Utility functions for ROI Calculation and Indian Currency Formatting
 */

export function formatINR(amount, withSymbol = true) {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return '--';
  }

  const num = Number(amount);
  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const parts = absNum.toFixed(0).split('.');
  let integerPart = parts[0];
  
  if (integerPart.length > 3) {
    const lastThree = integerPart.substring(integerPart.length - 3);
    const otherNumbers = integerPart.substring(0, integerPart.length - 3);
    integerPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }

  const sign = isNegative ? '-' : '';
  const symbol = withSymbol ? '₹ ' : '';
  return `${sign}${symbol}${integerPart}`;
}

export function formatPercent(val) {
  if (val === undefined || val === null || isNaN(Number(val))) {
    return '--';
  }
  return `${Number(val).toFixed(2)}%`;
}

export function formatMonths(months) {
  if (months === undefined || months === null || isNaN(Number(months))) {
    return '--';
  }
  const val = Number(months);
  if (val === 0) return 'Immediate';
  if (val < 0) return 'N/A';
  return `${val.toFixed(2)} Months`;
}

export function calculateRoiModel({
  averageMonthlySalary,
  headcount,
  automationPercentage,
  implementationCost = 0,
  annualOperatingCost = 0
}) {
  const salary = Number(averageMonthlySalary) || 0;
  const count = Number(headcount) || 0;
  const autoPercent = Number(automationPercentage) || 0;
  const implCost = Number(implementationCost) || 0;
  const opCost = Number(annualOperatingCost) || 0;

  if (salary <= 0 || count <= 0 || autoPercent <= 0) {
    return null;
  }

  const monthlyLaborCost = count * salary;
  const annualLaborCost = monthlyLaborCost * 12;
  const grossMonthlySavings = monthlyLaborCost * (autoPercent / 100);
  const grossAnnualSavings = grossMonthlySavings * 12;
  const annualAiOperatingCost = opCost;
  const annualNetBenefit = grossAnnualSavings - annualAiOperatingCost;
  const firstYearNetBenefit = annualNetBenefit - implCost;

  let roiPercentage = 0;
  if (implCost > 0) {
    roiPercentage = ((firstYearNetBenefit) / implCost) * 100;
  }

  const monthlyNetSavings = grossMonthlySavings - (annualAiOperatingCost / 12);

  let paybackPeriodMonths = null;
  if (implCost > 0 && monthlyNetSavings > 0) {
    paybackPeriodMonths = implCost / monthlyNetSavings;
  } else if (implCost === 0) {
    paybackPeriodMonths = 0;
  }

  return {
    monthly_labor_cost: monthlyLaborCost,
    annual_labor_cost: annualLaborCost,
    gross_monthly_savings: grossMonthlySavings,
    gross_annual_savings: grossAnnualSavings,
    annual_operating_cost: annualAiOperatingCost,
    annual_net_benefit: annualNetBenefit,
    first_year_net_benefit: firstYearNetBenefit,
    roi_percentage: roiPercentage,
    monthly_net_savings: monthlyNetSavings,
    payback_period_months: paybackPeriodMonths,
    implementation_cost: implCost,
    headcount: count,
    automation_percentage: autoPercent,
    average_monthly_salary: salary
  };
}
