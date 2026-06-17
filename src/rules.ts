import { ValidationRule, FieldType } from './types';

export const NAME_PATTERN = /^[\u4e00-\u9fa5a-zA-Z\s·]{2,20}$/;
export const PHONE_PATTERN = /^1[3-9]\d{9}$/;
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
export const CHINESE_ADDRESS_PATTERN = /^[\u4e00-\u9fa5a-zA-Z0-9\s\-_,\.，。、（）()《》【】\[\]""''':：;；]{5,}$/;

export const builtInValidators: Record<string, (value: any, params?: Record<string, any>) => boolean | string> = {
  name: (value: any) => {
    if (value === undefined || value === null || value === '') return true;
    return NAME_PATTERN.test(String(value));
  },

  phone: (value: any) => {
    if (value === undefined || value === null || value === '') return true;
    return PHONE_PATTERN.test(String(value));
  },

  email: (value: any) => {
    if (value === undefined || value === null || value === '') return true;
    return EMAIL_PATTERN.test(String(value));
  },

  date: (value: any) => {
    if (value === undefined || value === null || value === '') return true;
    const strValue = String(value);
    if (!DATE_PATTERN.test(strValue)) return false;
    const date = new Date(strValue);
    return date instanceof Date && !isNaN(date.getTime());
  },

  amount: (value: any) => {
    if (value === undefined || value === null || value === '') return true;
    return AMOUNT_PATTERN.test(String(value));
  },

  address: (value: any) => {
    if (value === undefined || value === null || value === '') return true;
    return CHINESE_ADDRESS_PATTERN.test(String(value));
  },

  multiselect: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null) return true;
    if (!Array.isArray(value)) return false;
    const { min = 0, max = Infinity } = params || {};
    return value.length >= min && value.length <= max;
  },

  required: (value: any) => {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') return value.trim() !== '';
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object' && value !== null) return Object.keys(value).length > 0;
    return true;
  },

  minLength: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null || value === '') return true;
    const { minLength } = params || {};
    if (minLength === undefined) return true;
    return String(value).length >= minLength;
  },

  maxLength: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null || value === '') return true;
    const { maxLength } = params || {};
    if (maxLength === undefined) return true;
    return String(value).length <= maxLength;
  },

  min: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null || value === '') return true;
    const { min } = params || {};
    if (min === undefined) return true;
    const numValue = Number(value);
    return !isNaN(numValue) && numValue >= min;
  },

  max: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null || value === '') return true;
    const { max } = params || {};
    if (max === undefined) return true;
    const numValue = Number(value);
    return !isNaN(numValue) && numValue <= max;
  },

  pattern: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null || value === '') return true;
    const { pattern } = params || {};
    if (!pattern) return true;
    const regex = pattern instanceof RegExp ? pattern : new RegExp(pattern);
    return regex.test(String(value));
  },

  unique: (value: any, params?: Record<string, any>) => {
    if (value === undefined || value === null || value === '') return true;
    const { existingValues = [] } = params || {};
    return !existingValues.includes(value);
  }
};

export const getDefaultRulesForType = (type: FieldType, required: boolean = false): ValidationRule[] => {
  const rules: ValidationRule[] = [];

  if (required) {
    rules.push({ required: true });
  }

  switch (type) {
    case 'name':
      rules.push({ type: 'name', pattern: NAME_PATTERN });
      break;
    case 'phone':
      rules.push({ type: 'phone', pattern: PHONE_PATTERN });
      break;
    case 'email':
      rules.push({ type: 'email', pattern: EMAIL_PATTERN });
      break;
    case 'date':
      rules.push({ type: 'date', pattern: DATE_PATTERN });
      break;
    case 'amount':
      rules.push({ type: 'amount', pattern: AMOUNT_PATTERN });
      break;
    case 'address':
      rules.push({ type: 'address', pattern: CHINESE_ADDRESS_PATTERN });
      break;
    case 'number':
      rules.push({ type: 'number', pattern: /^-?\d+(\.\d+)?$/ });
      break;
    case 'multiselect':
      rules.push({ type: 'multiselect' });
      break;
    default:
      break;
  }

  return rules;
};
