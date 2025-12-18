import { FrequencyConfig, Frequency, SubDivision } from '../types';

/**
 * Frequency configuration table
 * Maps frequencies to their sub-divisions
 */
export const FREQUENCY_CONFIGS: FrequencyConfig[] = [
  { id: 1, frequency: 'weekly', subDivision: 'days' },
  { id: 2, frequency: 'monthly', subDivision: 'weeks' },
  { id: 3, frequency: 'quarterly', subDivision: 'weeks' },
  { id: 4, frequency: 'semi_year', subDivision: 'weeks' },
  { id: 5, frequency: 'annual', subDivision: 'weeks' },
];

/**
 * Get the sub-division for a given frequency
 */
export function getSubDivisionForFrequency(frequency: Frequency): SubDivision {
  const config = FREQUENCY_CONFIGS.find(fc => fc.frequency === frequency);
  return config?.subDivision || 'days'; // Default to days
}

/**
 * Get frequency config by frequency type
 */
export function getFrequencyConfig(frequency: Frequency): FrequencyConfig | undefined {
  return FREQUENCY_CONFIGS.find(fc => fc.frequency === frequency);
}

