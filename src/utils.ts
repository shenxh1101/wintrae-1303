import {
  SeverityLevel,
  FormatMessageOptions,
  MessageFormatter,
  ValidationError,
  FieldValidationResult,
  ProgressResult,
  FormValidationResult,
  FieldConfig
} from './types';
import { DEFAULT_MESSAGES, DEFAULT_SUGGESTIONS, ERROR_CODES, SEVERITY_LEVELS } from './constants';

export const isEmptyValue = (value: any): boolean => {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object' && value !== null) return Object.keys(value).length === 0;
  return false;
};

export const formatMessage: MessageFormatter = (options: FormatMessageOptions): string => {
  const { fieldLabel, rule, params = {} } = options;
  const template = DEFAULT_MESSAGES[rule] || DEFAULT_MESSAGES.custom;
  
  let message = template.replace('{fieldLabel}', fieldLabel);
  
  Object.entries(params).forEach(([key, value]) => {
    message = message.replace(`{${key}}`, String(value));
  });
  
  return message;
};

export const formatSuggestion = (rule: string, fieldLabel: string, params?: Record<string, any>): string => {
  const template = DEFAULT_SUGGESTIONS[rule] || DEFAULT_SUGGESTIONS.custom;
  
  let suggestion = template.replace('{fieldLabel}', fieldLabel);
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      suggestion = suggestion.replace(`{${key}}`, String(value));
    });
  }
  
  return suggestion;
};

export const getErrorCode = (rule: string): string => {
  return ERROR_CODES[rule] || ERROR_CODES.custom;
};

export const compareSeverity = (a: SeverityLevel, b: SeverityLevel): number => {
  return SEVERITY_LEVELS[b] - SEVERITY_LEVELS[a];
};

export const sortErrorsBySeverity = (errors: ValidationError[], severityOrder: SeverityLevel[]): ValidationError[] => {
  const orderMap = new Map(severityOrder.map((s, i) => [s, i]));
  return [...errors].sort((a, b) => {
    const orderA = orderMap.get(a.severity) ?? Infinity;
    const orderB = orderMap.get(b.severity) ?? Infinity;
    return orderA - orderB;
  });
};

export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T;
  if (obj instanceof RegExp) return new RegExp(obj.source, obj.flags) as unknown as T;
  if (Array.isArray(obj)) return obj.map(item => deepClone(item)) as unknown as T;
  
  const cloned = {} as T;
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }
  return cloned;
};

export const generateId = (): string => {
  return `fv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const isFieldVisible = (
  field: FieldConfig,
  formData: Record<string, any>
): boolean => {
  if (field.visible === undefined) return true;
  if (typeof field.visible === 'boolean') return field.visible;
  try {
    return field.visible(formData);
  } catch {
    return true;
  }
};

export const isFieldDisabled = (
  field: FieldConfig,
  formData: Record<string, any>
): boolean => {
  if (field.disabled === undefined) return false;
  if (typeof field.disabled === 'boolean') return field.disabled;
  try {
    return field.disabled(formData);
  } catch {
    return false;
  }
};

export const checkDuplicateValues = (
  fields: FieldConfig[],
  formData: Record<string, any>
): Map<string, string[]> => {
  const valueMap = new Map<string, Map<any, string[]>>();
  const duplicates = new Map<string, string[]>();

  fields.forEach(field => {
    if (!field.unique) return;
    if (isFieldDisabled(field, formData)) return;
    if (!isFieldVisible(field, formData)) return;

    const value = formData[field.name];
    if (isEmptyValue(value)) return;

    const scope = field.uniqueScope || fields.map(f => f.name);
    const scopeKey = scope.sort().join('|');
    
    if (!valueMap.has(scopeKey)) {
      valueMap.set(scopeKey, new Map<any, string[]>());
    }
    
    const scopeMap = valueMap.get(scopeKey)!;
    if (!scopeMap.has(value)) {
      scopeMap.set(value, []);
    }
    scopeMap.get(value)!.push(field.name);
  });

  valueMap.forEach((scopeMap) => {
    scopeMap.forEach((fieldNames, _value) => {
      if (fieldNames.length > 1) {
        fieldNames.forEach(name => {
          if (!duplicates.has(name)) {
            duplicates.set(name, []);
          }
          duplicates.set(name, [...new Set([...duplicates.get(name)!, ...fieldNames.filter(n => n !== name)])]);
        });
      }
    });
  });

  return duplicates;
};

export const calculateProgress = (
  fields: FieldConfig[],
  formData: Record<string, any>,
  fieldResults: Record<string, FieldValidationResult>
): ProgressResult => {
  const visibleFields = fields.filter(f => isFieldVisible(f, formData) && !isFieldDisabled(f, formData));
  
  let totalFields = 0;
  let completedFields = 0;
  let requiredFields = 0;
  let completedRequiredFields = 0;
  const byGroup: Record<string, {
    totalFields: number;
    completedFields: number;
    requiredFields: number;
    completedRequiredFields: number;
  }> = {};

  visibleFields.forEach(field => {
    const groupName = field.group || 'default';
    if (!byGroup[groupName]) {
      byGroup[groupName] = {
        totalFields: 0,
        completedFields: 0,
        requiredFields: 0,
        completedRequiredFields: 0
      };
    }

    const weight = field.weight || 1;
    totalFields += weight;
    byGroup[groupName].totalFields += weight;

    if (field.required) {
      requiredFields += weight;
      byGroup[groupName].requiredFields += weight;
    }

    const result = fieldResults[field.name];
    const isCompleted = result ? result.valid && !result.isEmpty : !isEmptyValue(formData[field.name]);

    if (isCompleted) {
      completedFields += weight;
      byGroup[groupName].completedFields += weight;
      if (field.required) {
        completedRequiredFields += weight;
        byGroup[groupName].completedRequiredFields += weight;
      }
    }
  });

  const groupProgress: Record<string, any> = {};
  Object.entries(byGroup).forEach(([groupName, data]) => {
    groupProgress[groupName] = {
      groupName,
      totalFields: data.totalFields,
      completedFields: data.completedFields,
      percentage: data.totalFields > 0 ? Math.round((data.completedFields / data.totalFields) * 100) : 0,
      requiredFields: data.requiredFields,
      completedRequiredFields: data.completedRequiredFields
    };
  });

  return {
    totalFields,
    completedFields,
    incompleteFields: totalFields - completedFields,
    percentage: totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0,
    requiredFields,
    completedRequiredFields,
    byGroup: groupProgress
  };
};

export const generateReadableReport = (
  result: FormValidationResult,
  locale: string = 'zh-CN'
): string => {
  const lines: string[] = [];
  
  lines.push(`表单校验${result.valid ? '通过' : '未通过'}`);
  lines.push(`校验时间: ${new Date(result.validatedAt).toLocaleString(locale)}`);
  lines.push(`耗时: ${result.duration}ms`);
  lines.push(`填写进度: ${result.progress.percentage}% (${result.progress.completedFields}/${result.progress.totalFields})`);
  
  if (result.summary.totalErrors > 0) {
    lines.push(`\n错误 (${result.summary.totalErrors}项):`);
    result.errors.slice(0, 5).forEach(err => {
      lines.push(`  - ${err.message}`);
    });
    if (result.errors.length > 5) {
      lines.push(`  ... 还有${result.errors.length - 5}项错误`);
    }
  }
  
  if (result.summary.totalWarnings > 0) {
    lines.push(`\n警告 (${result.summary.totalWarnings}项):`);
    result.warnings.slice(0, 3).forEach(warn => {
      lines.push(`  - ${warn.message}`);
    });
  }
  
  if (result.summary.suggestions.length > 0) {
    lines.push(`\n修正建议:`);
    result.summary.suggestions.slice(0, 5).forEach(suggestion => {
      lines.push(`  - ${suggestion}`);
    });
  }
  
  return lines.join('\n');
};

export const generateSuggestions = (
  fieldResults: Record<string, FieldValidationResult>
): string[] => {
  const suggestions: string[] = [];
  const seen = new Set<string>();

  Object.values(fieldResults).forEach(result => {
    result.errors.forEach(err => {
      if (err.suggestion && !seen.has(err.suggestion)) {
        suggestions.push(err.suggestion);
        seen.add(err.suggestion);
      }
    });
    result.warnings.forEach(warn => {
      if (warn.suggestion && !seen.has(warn.suggestion)) {
        suggestions.push(warn.suggestion);
        seen.add(warn.suggestion);
      }
    });
  });

  return suggestions;
};

export const safeGetStorage = (key: string): any => {
  try {
    if (typeof localStorage !== 'undefined') {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
};

export const safeSetStorage = (key: string, value: any): boolean => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
};

export const safeRemoveStorage = (key: string): boolean => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
      return true;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
};
