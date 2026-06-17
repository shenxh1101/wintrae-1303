import {
  FieldConfig,
  ValidationRule,
  FieldValidationResult,
  FormValidationResult,
  ValidationError,
  ValidatorOptions,
  RegisterRuleOptions,
  SeverityLevel,
  ValidationSummary,
  ValidationTrigger
} from './types';
import {
  builtInValidators,
  getDefaultRulesForType
} from './rules';
import {
  DEFAULT_SEVERITY_ORDER,
  DEFAULT_STORAGE_KEY,
  DEFAULT_MAX_STORED_SUMMARIES
} from './constants';
import {
  isEmptyValue,
  formatMessage,
  formatSuggestion,
  getErrorCode,
  sortErrorsBySeverity,
  deepClone,
  isFieldVisible,
  isFieldDisabled,
  checkDuplicateValues,
  calculateProgress,
  generateReadableReport,
  generateSuggestions,
  safeGetStorage,
  safeSetStorage,
  safeRemoveStorage
} from './utils';

type EventCallback = (data: any) => void;

export class SmartFormValidator {
  private fields: Map<string, FieldConfig> = new Map();
  private formData: Record<string, any> = {};
  private fieldResults: Record<string, FieldValidationResult> = {};
  private dirtyFields: Set<string> = new Set();
  private customRules: Map<string, RegisterRuleOptions> = new Map();
  private options: ValidatorOptions;
  private lastValidationResult: FormValidationResult | null = null;
  private eventListeners: Map<string, EventCallback[]> = new Map();
  private storedSummaries: ValidationSummary[] = [];

  constructor(options: ValidatorOptions = {}) {
    this.options = {
      validateOnBlur: true,
      validateOnChange: false,
      validateOnInput: false,
      stopOnFirstError: false,
      showAllErrors: true,
      severityOrder: DEFAULT_SEVERITY_ORDER,
      locale: 'zh-CN',
      persistSummary: false,
      summaryStorageKey: DEFAULT_STORAGE_KEY,
      maxStoredSummaries: DEFAULT_MAX_STORED_SUMMARIES,
      ...options
    };

    this.loadStoredSummaries();
  }

  public registerField(config: FieldConfig): void {
    const existingRules = config.rules || [];
    const defaultRules = getDefaultRulesForType(config.type, config.required);
    const mergedRules = [...defaultRules, ...existingRules];

    this.fields.set(config.name, {
      ...config,
      rules: mergedRules
    });

    if (config.defaultValue !== undefined) {
      this.formData[config.name] = config.defaultValue;
    }

    this.initializeFieldResult(config.name);
  }

  public registerFields(configs: FieldConfig[]): void {
    configs.forEach(config => this.registerField(config));
  }

  public registerRule(options: RegisterRuleOptions): void {
    this.customRules.set(options.name, options);
  }

  public registerRules(options: RegisterRuleOptions[]): void {
    options.forEach(option => this.registerRule(option));
  }

  public setValue(fieldName: string, value: any): void {
    this.formData[fieldName] = value;
    this.dirtyFields.add(fieldName);
    
    if (this.fieldResults[fieldName]) {
      this.fieldResults[fieldName].value = value;
      this.fieldResults[fieldName].isEmpty = isEmptyValue(value);
    }
    
    this.emit('valueChange', { fieldName, value });
  }

  public setValues(values: Record<string, any>): void {
    Object.entries(values).forEach(([fieldName, value]) => {
      this.setValue(fieldName, value);
    });
  }

  public getValue(fieldName: string): any {
    return this.formData[fieldName];
  }

  public getValues(): Record<string, any> {
    return deepClone(this.formData);
  }

  public async validateField(
    fieldName: string,
    trigger: ValidationTrigger = 'manual'
  ): Promise<FieldValidationResult> {
    const field = this.fields.get(fieldName);
    if (!field) {
      throw new Error(`Field "${fieldName}" is not registered`);
    }

    const value = this.formData[fieldName];
    const isEmpty = isEmptyValue(value);
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    const infos: ValidationError[] = [];

    if (!isFieldVisible(field, this.formData) || isFieldDisabled(field, this.formData)) {
      const result: FieldValidationResult = {
        fieldName,
        label: field.label,
        valid: true,
        errors: [],
        warnings: [],
        infos: [],
        value,
        isEmpty,
        isDirty: this.dirtyFields.has(fieldName),
        validatedAt: Date.now()
      };
      this.fieldResults[fieldName] = result;
      return result;
    }

    const rules = field.rules || [];

    for (const rule of rules) {
      if (this.options.stopOnFirstError && errors.length > 0) break;

      const ruleTriggers = rule.trigger
        ? Array.isArray(rule.trigger) ? rule.trigger : [rule.trigger]
        : ['submit', 'manual'];

      if (!ruleTriggers.includes(trigger) && trigger !== 'submit' && trigger !== 'manual') {
        continue;
      }

      const validationErrors = await this.validateSingleRule(field, value, rule);
      
      validationErrors.forEach(err => {
        switch (err.severity) {
          case 'blocker':
          case 'error':
            errors.push(err);
            break;
          case 'warning':
            warnings.push(err);
            break;
          case 'info':
            infos.push(err);
            break;
        }
      });
    }

    const sortedErrors = sortErrorsBySeverity(errors, this.options.severityOrder!);
    const sortedWarnings = sortErrorsBySeverity(warnings, this.options.severityOrder!);
    const sortedInfos = sortErrorsBySeverity(infos, this.options.severityOrder!);

    const result: FieldValidationResult = {
      fieldName,
      label: field.label,
      valid: sortedErrors.length === 0,
      errors: sortedErrors,
      warnings: sortedWarnings,
      infos: sortedInfos,
      value,
      isEmpty,
      isDirty: this.dirtyFields.has(fieldName),
      validatedAt: Date.now()
    };

    this.fieldResults[fieldName] = result;
    this.emit('fieldValidated', result);

    return result;
  }

  public async validateFields(
    fieldNames: string[],
    trigger: ValidationTrigger = 'manual'
  ): Promise<Record<string, FieldValidationResult>> {
    const results: Record<string, FieldValidationResult> = {};
    
    for (const fieldName of fieldNames) {
      results[fieldName] = await this.validateField(fieldName, trigger);
      
      if (this.options.stopOnFirstError && !results[fieldName].valid) {
        break;
      }
    }

    return results;
  }

  public async validateAll(
    trigger: ValidationTrigger = 'submit'
  ): Promise<FormValidationResult> {
    const startTime = Date.now();
    const fieldNames = Array.from(this.fields.keys());
    const fieldResults: Record<string, FieldValidationResult> = {};

    for (const fieldName of fieldNames) {
      fieldResults[fieldName] = await this.validateField(fieldName, trigger);
      
      if (this.options.stopOnFirstError && !fieldResults[fieldName].valid) {
        break;
      }
    }

    const duplicateMap = checkDuplicateValues(
      Array.from(this.fields.values()),
      this.formData
    );

    duplicateMap.forEach((duplicateFields, fieldName) => {
      if (fieldResults[fieldName]) {
        const field = this.fields.get(fieldName)!;
        const error: ValidationError = {
          code: getErrorCode('unique'),
          message: formatMessage({
            fieldLabel: field.label,
            rule: 'unique'
          }),
          severity: 'error',
          rule: 'unique',
          suggestion: formatSuggestion('unique', field.label),
          params: { duplicateFields }
        };
        fieldResults[fieldName].errors.push(error);
        fieldResults[fieldName].valid = false;
      }
    });

    this.fieldResults = fieldResults;

    const allErrors: ValidationError[] = [];
    const allWarnings: ValidationError[] = [];
    const allInfos: ValidationError[] = [];
    let firstError: FieldValidationResult | undefined;

    const sortedFieldNames = this.sortFieldsByOrder(fieldNames);

    for (const fieldName of sortedFieldNames) {
      const result = fieldResults[fieldName];
      if (!result) continue;

      allErrors.push(...result.errors);
      allWarnings.push(...result.warnings);
      allInfos.push(...result.infos);

      if (!firstError && !result.valid) {
        firstError = result;
      }
    }

    const valid = allErrors.length === 0;
    const progress = calculateProgress(
      Array.from(this.fields.values()),
      this.formData,
      fieldResults
    );

    const fieldsWithErrors = Object.values(fieldResults)
      .filter(r => !r.valid)
      .map(r => r.fieldName);

    const fieldsWithWarnings = Object.values(fieldResults)
      .filter(r => r.warnings.length > 0)
      .map(r => r.fieldName);

    const duplicateFields = Array.from(duplicateMap.keys());

    const incompleteGroups = Object.entries(progress.byGroup)
      .filter(([, gp]) => gp.percentage < 100)
      .map(([groupName]) => groupName);

    const suggestions = generateSuggestions(fieldResults);

    const summary: ValidationSummary = {
      formId: this.options.formId,
      totalErrors: allErrors.length,
      totalWarnings: allWarnings.length,
      totalInfos: allInfos.length,
      fieldsWithErrors,
      fieldsWithWarnings,
      duplicateFields,
      incompleteGroups,
      userReadableReport: '',
      suggestions,
      timestamp: Date.now(),
      formDataSnapshot: deepClone(this.formData)
    };

    const result: FormValidationResult = {
      valid,
      fields: fieldResults,
      errors: sortErrorsBySeverity(allErrors, this.options.severityOrder!),
      warnings: sortErrorsBySeverity(allWarnings, this.options.severityOrder!),
      infos: sortErrorsBySeverity(allInfos, this.options.severityOrder!),
      firstError,
      progress,
      summary: {
        ...summary,
        userReadableReport: ''
      },
      validatedAt: Date.now(),
      duration: Date.now() - startTime
    };

    result.summary.userReadableReport = generateReadableReport(result, this.options.locale);

    this.lastValidationResult = result;
    this.saveSummary(result.summary);
    this.emit('formValidated', result);

    return result;
  }

  public validateOnEvent(
    fieldName: string,
    eventType: 'blur' | 'change' | 'input'
  ): Promise<FieldValidationResult | null> {
    const shouldValidate = 
      (eventType === 'blur' && this.options.validateOnBlur) ||
      (eventType === 'change' && this.options.validateOnChange) ||
      (eventType === 'input' && this.options.validateOnInput);

    if (shouldValidate) {
      return this.validateField(fieldName, eventType as ValidationTrigger);
    }

    return Promise.resolve(null);
  }

  public clearFieldStatus(fieldName: string): void {
    const field = this.fields.get(fieldName);
    if (field) {
      this.initializeFieldResult(fieldName);
      this.dirtyFields.delete(fieldName);
    }
  }

  public clearAllStatus(): void {
    Array.from(this.fields.keys()).forEach(fieldName => {
      this.clearFieldStatus(fieldName);
    });
    this.lastValidationResult = null;
  }

  public resetForm(): void {
    this.formData = {};
    this.fields.forEach(field => {
      if (field.defaultValue !== undefined) {
        this.formData[field.name] = field.defaultValue;
      }
    });
    this.clearAllStatus();
    this.emit('formReset', {});
  }

  public getFieldResult(fieldName: string): FieldValidationResult | undefined {
    return this.fieldResults[fieldName];
  }

  public getAllResults(): Record<string, FieldValidationResult> {
    return deepClone(this.fieldResults);
  }

  public getLastResult(): FormValidationResult | null {
    return this.lastValidationResult ? deepClone(this.lastValidationResult) : null;
  }

  public getFirstError(): FieldValidationResult | undefined {
    const sortedFieldNames = this.sortFieldsByOrder(Array.from(this.fields.keys()));
    
    for (const fieldName of sortedFieldNames) {
      const result = this.fieldResults[fieldName];
      if (result && !result.valid) {
        return result;
      }
    }
    return undefined;
  }

  public getIncompleteByGroup(): Record<string, string[]> {
    const groups: Record<string, string[]> = {};

    Object.values(this.fieldResults).forEach(result => {
      const field = this.fields.get(result.fieldName);
      if (!field) return;

      const groupName = field.group || 'default';
      if (!groups[groupName]) {
        groups[groupName] = [];
      }

      if (isEmptyValue(result.value) || !result.valid) {
        groups[groupName].push(result.fieldName);
      }
    });

    return groups;
  }

  public checkFieldVisible(fieldName: string): boolean {
    const field = this.fields.get(fieldName);
    return field ? isFieldVisible(field, this.formData) : false;
  }

  public checkFieldDisabled(fieldName: string): boolean {
    const field = this.fields.get(fieldName);
    return field ? isFieldDisabled(field, this.formData) : false;
  }

  public getProgress() {
    return calculateProgress(
      Array.from(this.fields.values()),
      this.formData,
      this.fieldResults
    );
  }

  public getSummary(): ValidationSummary | null {
    if (!this.lastValidationResult) return null;
    return deepClone(this.lastValidationResult.summary);
  }

  public getStoredSummaries(count?: number): ValidationSummary[] {
    const summaries = deepClone(this.storedSummaries);
    return count ? summaries.slice(0, count) : summaries;
  }

  public clearStoredSummaries(): void {
    this.storedSummaries = [];
    safeRemoveStorage(this.options.summaryStorageKey!);
  }

  public on(event: string, callback: EventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  public off(event: string, callback: EventCallback): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  public setOptions(options: Partial<ValidatorOptions>): void {
    this.options = { ...this.options, ...options };
  }

  public getFields(): FieldConfig[] {
    return deepClone(Array.from(this.fields.values()));
  }

  public getField(fieldName: string): FieldConfig | undefined {
    const field = this.fields.get(fieldName);
    return field ? deepClone(field) : undefined;
  }

  public destroy(): void {
    this.fields.clear();
    this.formData = {};
    this.fieldResults = {};
    this.dirtyFields.clear();
    this.customRules.clear();
    this.lastValidationResult = null;
    this.eventListeners.clear();
    this.storedSummaries = [];
  }

  private async validateSingleRule(
    field: FieldConfig,
    value: any,
    rule: ValidationRule
  ): Promise<ValidationError[]> {
    const errors: ValidationError[] = [];
    const ruleType = rule.type || 'custom';
    const severity: SeverityLevel = rule.severity || 'error';

    if (rule.required !== undefined) {
      const isValid = builtInValidators.required(value);
      if (!isValid) {
        errors.push(this.createError(field, 'required', rule, severity, { required: true }));
        return errors;
      }
    }

    if (isEmptyValue(value) && rule.required !== true) {
      return errors;
    }

    const isMultiselectType = ruleType === 'multiselect';

    if (rule.minLength !== undefined) {
      const isValid = builtInValidators.minLength(value, { minLength: rule.minLength });
      if (!isValid) {
        errors.push(this.createError(field, 'minLength', rule, severity, { minLength: rule.minLength }));
      }
    }

    if (rule.maxLength !== undefined) {
      const isValid = builtInValidators.maxLength(value, { maxLength: rule.maxLength });
      if (!isValid) {
        errors.push(this.createError(field, 'maxLength', rule, severity, { maxLength: rule.maxLength }));
      }
    }

    if (rule.min !== undefined && !isMultiselectType) {
      const isValid = builtInValidators.min(value, { min: rule.min });
      if (!isValid) {
        errors.push(this.createError(field, 'min', rule, severity, { min: rule.min }));
      }
    }

    if (rule.max !== undefined && !isMultiselectType) {
      const isValid = builtInValidators.max(value, { max: rule.max });
      if (!isValid) {
        errors.push(this.createError(field, 'max', rule, severity, { max: rule.max }));
      }
    }

    if (rule.pattern) {
      const isValid = builtInValidators.pattern(value, { pattern: rule.pattern });
      if (!isValid) {
        errors.push(this.createError(field, ruleType, rule, severity, { pattern: rule.pattern }));
      }
    }

    if (builtInValidators[ruleType] && ruleType !== 'pattern' && ruleType !== 'required') {
      const params = this.extractRuleParams(rule);
      if (isMultiselectType && rule.min !== undefined) params.min = rule.min;
      if (isMultiselectType && rule.max !== undefined) params.max = rule.max;
      
      const isValid = builtInValidators[ruleType](value, params);
      if (isValid === false || (typeof isValid === 'string')) {
        const customMessage = typeof isValid === 'string' ? isValid : undefined;
        errors.push(this.createError(field, ruleType, rule, severity, params, customMessage));
      }
    }

    if (this.customRules.has(ruleType)) {
      const customRule = this.customRules.get(ruleType)!;
      const params = this.extractRuleParams(rule);
      const isValid = customRule.validator(value, params);
      
      if (typeof (isValid as any)?.then === 'function') {
        const asyncResult = await (isValid as unknown as Promise<boolean | string>);
        if (asyncResult === false || (typeof asyncResult === 'string')) {
          const customMessage = typeof asyncResult === 'string' ? asyncResult : undefined;
          errors.push(this.createError(field, ruleType, rule, severity, params, customMessage));
        }
      } else if (isValid === false || (typeof isValid === 'string')) {
        const customMessage = typeof isValid === 'string' ? isValid : undefined;
        errors.push(this.createError(field, ruleType, rule, severity, params, customMessage));
      }
    }

    if (rule.validator) {
      const isValid = rule.validator(value, this.formData);
      
      if (typeof (isValid as any)?.then === 'function') {
        const asyncResult = await (isValid as unknown as Promise<boolean | string>);
        if (asyncResult === false || (typeof asyncResult === 'string')) {
          const customMessage = typeof asyncResult === 'string' ? asyncResult : undefined;
          errors.push(this.createError(field, 'custom', rule, severity, {}, customMessage));
        }
      } else if (isValid === false || (typeof isValid === 'string')) {
        const customMessage = typeof isValid === 'string' ? isValid : undefined;
        errors.push(this.createError(field, 'custom', rule, severity, {}, customMessage));
      }
    }

    return errors;
  }

  private createError(
    field: FieldConfig,
    ruleName: string,
    rule: ValidationRule,
    severity: SeverityLevel,
    params: Record<string, any>,
    customMessage?: string
  ): ValidationError {
    const message = customMessage || rule.message || formatMessage({
      fieldLabel: field.label,
      rule: ruleName,
      params,
      locale: this.options.locale
    });

    const suggestion = formatSuggestion(ruleName, field.label, params);

    return {
      code: getErrorCode(ruleName),
      message,
      severity,
      rule: ruleName,
      suggestion,
      params
    };
  }

  private extractRuleParams(rule: ValidationRule): Record<string, any> {
    const params: Record<string, any> = {};
    const relevantKeys = ['minLength', 'maxLength', 'min', 'max', 'pattern'];
    relevantKeys.forEach(key => {
      if (rule[key as keyof ValidationRule] !== undefined) {
        params[key] = rule[key as keyof ValidationRule];
      }
    });
    return params;
  }

  private initializeFieldResult(fieldName: string): void {
    const field = this.fields.get(fieldName);
    if (field) {
      this.fieldResults[fieldName] = {
        fieldName,
        label: field.label,
        valid: true,
        errors: [],
        warnings: [],
        infos: [],
        value: this.formData[fieldName],
        isEmpty: isEmptyValue(this.formData[fieldName]),
        isDirty: false,
        validatedAt: 0
      };
    }
  }

  private sortFieldsByOrder(fieldNames: string[]): string[] {
    const fieldOrder: Map<string, number> = new Map();
    let index = 0;
    this.fields.forEach((_field, name) => {
      fieldOrder.set(name, index++);
    });
    
    return [...fieldNames].sort((a, b) => {
      const orderA = fieldOrder.get(a) ?? Infinity;
      const orderB = fieldOrder.get(b) ?? Infinity;
      return orderA - orderB;
    });
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (err) {
          console.error(`Error in event listener for "${event}":`, err);
        }
      });
    }
  }

  private loadStoredSummaries(): void {
    if (!this.options.persistSummary) return;
    
    const stored = safeGetStorage(this.options.summaryStorageKey!);
    if (stored && Array.isArray(stored)) {
      this.storedSummaries = stored.slice(0, this.options.maxStoredSummaries);
    }
  }

  private saveSummary(summary: ValidationSummary): void {
    this.storedSummaries.unshift(deepClone(summary));
    
    const maxCount = this.options.maxStoredSummaries || DEFAULT_MAX_STORED_SUMMARIES;
    if (this.storedSummaries.length > maxCount) {
      this.storedSummaries = this.storedSummaries.slice(0, maxCount);
    }

    if (this.options.persistSummary) {
      safeSetStorage(this.options.summaryStorageKey!, this.storedSummaries);
    }
  }
}
