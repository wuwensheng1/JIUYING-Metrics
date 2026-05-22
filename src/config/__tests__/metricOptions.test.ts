import { describe, it, expect } from 'vitest';
import {
  dataReliabilityOptions,
  businessDomainOptions,
  timePeriodOptions,
  organizationOptions,
  deviceOptions,
  equipmentOptions,
} from '../metricOptions';

describe('metricOptions', () => {
  it('dataReliabilityOptions has 3 options', () => {
    expect(dataReliabilityOptions).toHaveLength(3);
    expect(dataReliabilityOptions[0]).toEqual({ value: 'high', label: '高' });
    expect(dataReliabilityOptions[2]).toEqual({ value: 'low', label: '低' });
  });

  it('businessDomainOptions has 6 options', () => {
    expect(businessDomainOptions).toHaveLength(6);
    expect(businessDomainOptions.map(o => o.value)).toEqual([
      'production', 'sales', 'procurement', 'inventory', 'quality', 'equipment_mgmt',
    ]);
  });

  it('timePeriodOptions has 6 options', () => {
    expect(timePeriodOptions).toHaveLength(6);
    expect(timePeriodOptions[0]).toEqual({ value: 'shift', label: '班' });
    expect(timePeriodOptions[5]).toEqual({ value: 'year', label: '年' });
  });

  it('organizationOptions has 7 options', () => {
    expect(organizationOptions).toHaveLength(7);
    expect(organizationOptions[0]).toEqual({ value: 'company_dept', label: '公司部门' });
  });

  it('deviceOptions has 3 options', () => {
    expect(deviceOptions).toHaveLength(3);
    expect(deviceOptions[0]).toEqual({ value: 'device_a', label: '装置A' });
  });

  it('equipmentOptions has 3 options', () => {
    expect(equipmentOptions).toHaveLength(3);
    expect(equipmentOptions[0]).toEqual({ value: 'reactor', label: '反应釜' });
  });

  it('all options have value and label properties', () => {
    const allOptions = [
      dataReliabilityOptions,
      businessDomainOptions,
      timePeriodOptions,
      organizationOptions,
      deviceOptions,
      equipmentOptions,
    ];
    for (const options of allOptions) {
      for (const option of options) {
        expect(option).toHaveProperty('value');
        expect(option).toHaveProperty('label');
        expect(typeof option.value).toBe('string');
        expect(typeof option.label).toBe('string');
      }
    }
  });

  it('all option values are unique within each category', () => {
    const allOptions = [
      dataReliabilityOptions,
      businessDomainOptions,
      timePeriodOptions,
      organizationOptions,
      deviceOptions,
      equipmentOptions,
    ];
    for (const options of allOptions) {
      const values = options.map(o => o.value);
      expect(new Set(values).size).toBe(values.length);
    }
  });
});
