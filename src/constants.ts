import { SeverityLevel, FieldType } from './types';

export const SEVERITY_LEVELS: Record<SeverityLevel, number> = {
  info: 0,
  warning: 1,
  error: 2,
  blocker: 3
};

export const DEFAULT_SEVERITY_ORDER: SeverityLevel[] = ['blocker', 'error', 'warning', 'info'];

export const FIELD_TYPE_RULES: Record<FieldType, string> = {
  name: 'name',
  phone: 'phone',
  date: 'date',
  amount: 'amount',
  address: 'address',
  multiselect: 'multiselect',
  text: 'text',
  email: 'email',
  number: 'number',
  custom: 'custom'
};

export const DEFAULT_MESSAGES: Record<string, string> = {
  required: '{fieldLabel}为必填项',
  minLength: '{fieldLabel}长度不能少于{minLength}个字符',
  maxLength: '{fieldLabel}长度不能超过{maxLength}个字符',
  min: '{fieldLabel}不能小于{min}',
  max: '{fieldLabel}不能大于{max}',
  pattern: '{fieldLabel}格式不正确',
  email: '{fieldLabel}邮箱格式不正确',
  phone: '{fieldLabel}手机号格式不正确，请输入11位有效手机号',
  name: '{fieldLabel}请输入真实姓名，长度2-20个字符',
  date: '{fieldLabel}日期格式不正确，请使用YYYY-MM-DD格式',
  amount: '{fieldLabel}金额格式不正确，请输入有效数字',
  address: '{fieldLabel}地址信息不完整，请补充详细地址',
  multiselect: '{fieldLabel}请至少选择{min}项，最多选择{max}项',
  unique: '{fieldLabel}已存在，请输入不同的值',
  custom: '{fieldLabel}校验未通过'
};

export const DEFAULT_SUGGESTIONS: Record<string, string> = {
  required: '请填写{fieldLabel}',
  minLength: '请将{fieldLabel}补充至{minLength}个字符以上',
  maxLength: '请将{fieldLabel}精简至{maxLength}个字符以内',
  min: '请输入大于或等于{min}的数值',
  max: '请输入小于或等于{max}的数值',
  pattern: '请检查{fieldLabel}的格式是否正确',
  email: '请输入有效的邮箱地址，例如：example@domain.com',
  phone: '请输入11位中国大陆手机号，例如：13800138000',
  name: '请输入您的真实姓名，支持中文和英文',
  date: '请选择或输入有效的日期，格式为年-月-日',
  amount: '请输入有效的金额数字，最多支持两位小数',
  address: '请填写完整的地址信息，包括省市区和详细街道',
  multiselect: '请重新选择，确保选择数量符合要求',
  unique: '请更换一个{fieldLabel}，当前值已被使用',
  custom: '请检查{fieldLabel}的输入内容'
};

export const ERROR_CODES: Record<string, string> = {
  required: 'REQUIRED_FIELD',
  minLength: 'MIN_LENGTH_EXCEEDED',
  maxLength: 'MAX_LENGTH_EXCEEDED',
  min: 'MIN_VALUE_EXCEEDED',
  max: 'MAX_VALUE_EXCEEDED',
  pattern: 'PATTERN_MISMATCH',
  email: 'INVALID_EMAIL',
  phone: 'INVALID_PHONE',
  name: 'INVALID_NAME',
  date: 'INVALID_DATE',
  amount: 'INVALID_AMOUNT',
  address: 'INVALID_ADDRESS',
  multiselect: 'INVALID_MULTISELECT',
  unique: 'DUPLICATE_VALUE',
  custom: 'CUSTOM_VALIDATION_FAILED'
};

export const DEFAULT_STORAGE_KEY = 'smart_form_validator_summaries';
export const DEFAULT_MAX_STORED_SUMMARIES = 10;
