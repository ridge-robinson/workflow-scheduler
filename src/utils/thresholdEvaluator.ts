import { ThresholdCondition, ComparisonOperator } from '../types';

/**
 * Evaluate a threshold condition against a value
 * @param condition The threshold condition to evaluate
 * @param actualValue The actual value to compare against
 * @returns true if the condition matches, false otherwise
 */
export function evaluateThresholdCondition(
  condition: ThresholdCondition,
  actualValue: number
): boolean {
  const { operator, value } = condition;
  
  switch (operator) {
    case '>=':
      return actualValue >= value;
    case '<=':
      return actualValue <= value;
    case '>':
      return actualValue > value;
    case '<':
      return actualValue < value;
    case '=':
      return actualValue === value;
    default:
      return false;
  }
}

/**
 * Format a threshold condition for display
 */
export function formatThresholdCondition(condition: ThresholdCondition): string {
  const operatorSymbols: Record<ComparisonOperator, string> = {
    '>=': '≥',
    '<=': '≤',
    '>': '>',
    '<': '<',
    '=': '=',
  };
  
  return `${operatorSymbols[condition.operator]} ${condition.value} ${condition.subDivision}`;
}

