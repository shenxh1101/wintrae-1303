import { SmartFormValidator, FieldConfig } from '../src';

const validator = new SmartFormValidator();

validator.registerRules([
  {
    name: 'idCard',
    validator: (value: string) => {
      if (!value) return true;
      const idCardRegex = /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;
      if (!idCardRegex.test(value)) {
        return '身份证号码格式不正确';
      }
      const coefficients = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
      const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
      let sum = 0;
      for (let i = 0; i < 17; i++) {
        sum += parseInt(value[i]) * coefficients[i];
      }
      const checkCode = checkCodes[sum % 11];
      if (value[17].toUpperCase() !== checkCode) {
        return '身份证号码校验位不正确';
      }
      return true;
    },
    defaultMessage: '身份证号码无效',
    defaultSeverity: 'error'
  },
  {
    name: 'bankCard',
    validator: (value: string) => {
      if (!value) return true;
      const cardNumber = value.replace(/\s/g, '');
      if (!/^\d{16,19}$/.test(cardNumber)) {
        return '银行卡号应为16-19位数字';
      }
      let sum = 0;
      let isEven = false;
      for (let i = cardNumber.length - 1; i >= 0; i--) {
        let digit = parseInt(cardNumber[i]);
        if (isEven) {
          digit *= 2;
          if (digit > 9) digit -= 9;
        }
        sum += digit;
        isEven = !isEven;
      }
      if (sum % 10 !== 0) {
        return '银行卡号Luhn校验失败';
      }
      return true;
    },
    defaultMessage: '银行卡号无效',
    defaultSeverity: 'error'
  },
  {
    name: 'passwordStrength',
    validator: (value: string) => {
      if (!value) return true;
      let score = 0;
      if (value.length >= 8) score++;
      if (value.length >= 12) score++;
      if (/[a-z]/.test(value)) score++;
      if (/[A-Z]/.test(value)) score++;
      if (/\d/.test(value)) score++;
      if (/[!@#$%^&*(),.?":{}|<>]/.test(value)) score++;
      if (score < 3) {
        return '密码强度太弱，请增加密码复杂度';
      }
      if (score < 5) {
        return '密码强度中等，建议增加更多字符类型';
      }
      return true;
    },
    defaultMessage: '密码强度不足',
    defaultSeverity: 'warning'
  },
  {
    name: 'ageRange',
    validator: (value: string, params?: Record<string, any>) => {
      if (!value) return true;
      const { min = 0, max = 120 } = params || {};
      const birthDate = new Date(value);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      if (age < min || age > max) {
        return `年龄必须在${min}到${max}岁之间`;
      }
      return true;
    },
    defaultMessage: '年龄不符合要求',
    defaultSeverity: 'error'
  },
  {
    name: 'fieldMatch',
    validator: (_value: any, params?: Record<string, any>) => {
      const { fieldName, formData, targetField, label } = params || {};
      const targetValue = formData?.[targetField];
      const currentValue = formData?.[fieldName];
      if (currentValue && targetValue && currentValue !== targetValue) {
        return `${label}与${targetField}不一致`;
      }
      return true;
    },
    defaultMessage: '字段值不匹配',
    defaultSeverity: 'error'
  }
]);

const fields: FieldConfig[] = [
  {
    name: 'idCard',
    label: '身份证号码',
    type: 'text',
    required: true,
    rules: [
      { type: 'idCard' }
    ]
  },
  {
    name: 'bankCard',
    label: '银行卡号',
    type: 'text',
    required: true,
    rules: [
      { type: 'bankCard' }
    ]
  },
  {
    name: 'password',
    label: '密码',
    type: 'text',
    required: true,
    rules: [
      { minLength: 8 },
      { type: 'passwordStrength', severity: 'warning' }
    ]
  },
  {
    name: 'confirmPassword',
    label: '确认密码',
    type: 'text',
    required: true,
    rules: [
      {
        type: 'fieldMatch',
        validator: (value, formData) => {
          if (!value || !formData.password) return true;
          if (value !== formData.password) {
            return '两次输入的密码不一致';
          }
          return true;
        }
      }
    ]
  },
  {
    name: 'birthday',
    label: '出生日期',
    type: 'date',
    required: true,
    rules: [
      { type: 'ageRange', min: 18, max: 65 }
    ]
  }
];

validator.registerFields(fields);

async function demoCustomRules() {
  console.log('=== 自定义校验规则示例 ===\n');

  validator.setValue('idCard', '110101199001011234');
  validator.setValue('bankCard', '6222021234567890123');
  validator.setValue('password', 'Test@123456');
  validator.setValue('confirmPassword', 'Test@123456');
  validator.setValue('birthday', '1992-05-15');

  const result = await validator.validateAll();

  console.log('校验结果:', result.valid ? '通过' : '失败');
  
  if (!result.valid) {
    console.log('\n错误信息:');
    result.errors.forEach(err => {
      console.log(`  [${err.severity.toUpperCase()}] ${err.message}`);
    });
  }

  const passwordResult = validator.getFieldResult('password');
  if (passwordResult?.warnings.length > 0) {
    console.log('\n密码强度提示:');
    passwordResult.warnings.forEach(w => console.log(`  - ${w.message}`));
  }

  console.log('\n修正建议:');
  result.summary.suggestions.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

  console.log('\n=== 自定义规则示例完成 ===');
}

demoCustomRules().catch(console.error);
