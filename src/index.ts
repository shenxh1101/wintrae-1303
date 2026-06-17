import { SmartFormValidator } from './SmartFormValidator';

export { SmartFormValidator } from './SmartFormValidator';

export * from './types';

export {
  builtInValidators,
  getDefaultRulesForType,
  NAME_PATTERN,
  PHONE_PATTERN,
  EMAIL_PATTERN,
  DATE_PATTERN,
  AMOUNT_PATTERN,
  CHINESE_ADDRESS_PATTERN
} from './rules';

export {
  DEFAULT_MESSAGES,
  DEFAULT_SUGGESTIONS,
  ERROR_CODES,
  SEVERITY_LEVELS,
  DEFAULT_SEVERITY_ORDER,
  DEFAULT_STORAGE_KEY,
  DEFAULT_MAX_STORED_SUMMARIES
} from './constants';

export {
  isEmptyValue,
  formatMessage,
  formatSuggestion,
  getErrorCode,
  compareSeverity,
  sortErrorsBySeverity,
  deepClone,
  generateId,
  debounce,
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

export default SmartFormValidator;
