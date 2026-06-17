export type FieldType =
  | 'name'
  | 'phone'
  | 'date'
  | 'amount'
  | 'address'
  | 'multiselect'
  | 'text'
  | 'email'
  | 'number'
  | 'custom';

export type SeverityLevel = 'info' | 'warning' | 'error' | 'blocker';

export type ValidationTrigger = 'blur' | 'change' | 'input' | 'submit' | 'manual';

export interface ValidationRule {
  type?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp | string;
  message?: string;
  severity?: SeverityLevel;
  validator?: (value: any, formData: Record<string, any>) => boolean | string | Promise<boolean | string>;
  trigger?: ValidationTrigger | ValidationTrigger[];
}

export interface FieldConfig {
  name: string;
  label: string;
  type: FieldType;
  group?: string;
  required?: boolean;
  rules?: ValidationRule[];
  placeholder?: string;
  defaultValue?: any;
  options?: Array<{ label: string; value: any }>;
  visible?: boolean | ((formData: Record<string, any>) => boolean);
  disabled?: boolean | ((formData: Record<string, any>) => boolean);
  dependsOn?: string[];
  unique?: boolean;
  uniqueScope?: string[];
  weight?: number;
}

export interface FieldValidationResult {
  fieldName: string;
  label: string;
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  infos: ValidationError[];
  value: any;
  isEmpty: boolean;
  isDirty: boolean;
  validatedAt: number;
}

export interface ValidationError {
  code: string;
  message: string;
  severity: SeverityLevel;
  rule: string;
  suggestion?: string;
  params?: Record<string, any>;
}

export interface FormValidationResult {
  valid: boolean;
  fields: Record<string, FieldValidationResult>;
  errors: ValidationError[];
  warnings: ValidationError[];
  infos: ValidationError[];
  firstError?: FieldValidationResult;
  progress: ProgressResult;
  summary: ValidationSummary;
  validatedAt: number;
  duration: number;
}

export interface ProgressResult {
  totalFields: number;
  completedFields: number;
  incompleteFields: number;
  percentage: number;
  requiredFields: number;
  completedRequiredFields: number;
  byGroup: Record<string, GroupProgress>;
}

export interface GroupProgress {
  groupName: string;
  totalFields: number;
  completedFields: number;
  percentage: number;
  requiredFields: number;
  completedRequiredFields: number;
}

export interface ValidationSummary {
  formId?: string;
  totalErrors: number;
  totalWarnings: number;
  totalInfos: number;
  fieldsWithErrors: string[];
  fieldsWithWarnings: string[];
  duplicateFields: string[];
  incompleteGroups: string[];
  userReadableReport: string;
  suggestions: string[];
  timestamp: number;
  formDataSnapshot: Record<string, any>;
}

export interface ValidatorOptions {
  formId?: string;
  validateOnBlur?: boolean;
  validateOnChange?: boolean;
  validateOnInput?: boolean;
  stopOnFirstError?: boolean;
  showAllErrors?: boolean;
  severityOrder?: SeverityLevel[];
  locale?: string;
  persistSummary?: boolean;
  summaryStorageKey?: string;
  maxStoredSummaries?: number;
}

export interface RegisterRuleOptions {
  name: string;
  validator: (value: any, params?: Record<string, any>) => boolean | string;
  defaultMessage?: string;
  defaultSeverity?: SeverityLevel;
}

export interface FormatMessageOptions {
  fieldLabel: string;
  rule: string;
  params?: Record<string, any>;
  locale?: string;
}

export type MessageFormatter = (options: FormatMessageOptions) => string;
