import { SmartFormValidator, FieldConfig } from '../src';

const validator = new SmartFormValidator({
  formId: 'user-registration',
  validateOnBlur: true,
  validateOnChange: false,
  stopOnFirstError: false,
  persistSummary: true
});

const fields: FieldConfig[] = [
  {
    name: 'username',
    label: '用户名',
    type: 'text',
    group: 'account',
    required: true,
    rules: [
      { minLength: 3, maxLength: 20 },
      {
        pattern: /^[a-zA-Z0-9_]+$/,
        message: '用户名只能包含字母、数字和下划线'
      }
    ]
  },
  {
    name: 'realName',
    label: '真实姓名',
    type: 'name',
    group: 'personal',
    required: true
  },
  {
    name: 'phone',
    label: '手机号码',
    type: 'phone',
    group: 'personal',
    required: true,
    unique: true
  },
  {
    name: 'email',
    label: '邮箱地址',
    type: 'email',
    group: 'account',
    required: false
  },
  {
    name: 'birthday',
    label: '出生日期',
    type: 'date',
    group: 'personal',
    required: true
  },
  {
    name: 'amount',
    label: '预算金额',
    type: 'amount',
    group: 'financial',
    required: true,
    rules: [
      { min: 0, max: 1000000 }
    ]
  },
  {
    name: 'address',
    label: '联系地址',
    type: 'address',
    group: 'personal',
    required: false
  },
  {
    name: 'hobbies',
    label: '兴趣爱好',
    type: 'multiselect',
    group: 'personal',
    required: true,
    options: [
      { label: '阅读', value: 'reading' },
      { label: '运动', value: 'sports' },
      { label: '音乐', value: 'music' },
      { label: '旅行', value: 'travel' },
      { label: '摄影', value: 'photography' }
    ],
    rules: [
      { type: 'multiselect', min: 1, max: 3 }
    ]
  },
  {
    name: 'hasCompany',
    label: '是否有公司',
    type: 'custom',
    group: 'financial',
    required: true,
    defaultValue: false
  },
  {
    name: 'companyName',
    label: '公司名称',
    type: 'text',
    group: 'financial',
    required: true,
    visible: (formData) => formData.hasCompany === true
  }
];

validator.registerFields(fields);

validator.registerRule({
  name: 'strongPassword',
  validator: (value: string) => {
    if (!value) return true;
    const hasUpperCase = /[A-Z]/.test(value);
    const hasLowerCase = /[a-z]/.test(value);
    const hasNumbers = /\d/.test(value);
    const hasSpecialChar = /[!@#$%^&*]/.test(value);
    const isLongEnough = value.length >= 8;
    
    if (!(hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar && isLongEnough)) {
      return '密码需要包含大小写字母、数字和特殊字符，且长度至少8位';
    }
    return true;
  },
  defaultMessage: '密码强度不够',
  defaultSeverity: 'error'
});

validator.on('valueChange', ({ fieldName, value }) => {
  console.log(`字段 ${fieldName} 值变更为:`, value);
});

validator.on('fieldValidated', (result) => {
  console.log(`字段 ${result.fieldName} 校验结果:`, result.valid ? '通过' : '失败');
  if (!result.valid) {
    console.log('错误信息:', result.errors.map(e => e.message));
  }
});

validator.on('formValidated', (result) => {
  console.log('表单整体校验结果:', result.valid ? '通过' : '失败');
  console.log('填写进度:', result.progress.percentage + '%');
  console.log('错误总数:', result.summary.totalErrors);
  console.log('用户可读报告:', result.summary.userReadableReport);
});

async function demo() {
  console.log('=== 智能表单校验类库使用示例 ===\n');

  validator.setValue('username', 'user_123');
  validator.setValue('realName', '张三');
  validator.setValue('phone', '13800138000');
  validator.setValue('email', 'test@example.com');
  validator.setValue('birthday', '1990-01-15');
  validator.setValue('amount', '5000.00');
  validator.setValue('address', '北京市朝阳区某某街道123号');
  validator.setValue('hobbies', ['reading', 'music']);
  validator.setValue('hasCompany', true);
  validator.setValue('companyName', '某某科技有限公司');

  console.log('1. 实时校验单个字段 (blur 事件触发):');
  const blurResult = await validator.validateOnEvent('username', 'blur');
  console.log('   用户名校验结果:', blurResult?.valid ? '通过' : '失败');

  console.log('\n2. 手动校验单个字段:');
  const manualResult = await validator.validateField('phone');
  console.log('   手机号校验结果:', manualResult.valid ? '通过' : '失败');

  console.log('\n3. 提交前统一校验:');
  const submitResult = await validator.validateAll();
  console.log('   整体校验结果:', submitResult.valid ? '通过' : '失败');
  console.log('   首个错误字段:', submitResult.firstError?.fieldName || '无');
  console.log('   填写进度:', submitResult.progress.percentage + '%');

  console.log('\n4. 按分组统计未完成项:');
  const incompleteByGroup = validator.getIncompleteByGroup();
  Object.entries(incompleteByGroup).forEach(([group, fields]) => {
    console.log(`   ${group}组: ${fields.length > 0 ? fields.join(', ') : '全部完成'}`);
  });

  console.log('\n5. 分组进度统计:');
  Object.entries(submitResult.progress.byGroup).forEach(([group, data]) => {
    console.log(`   ${group}组: ${data.percentage}% (${data.completedFields}/${data.totalFields})`);
  });

  console.log('\n6. 修正建议:');
  submitResult.summary.suggestions.forEach((suggestion, index) => {
    console.log(`   ${index + 1}. ${suggestion}`);
  });

  console.log('\n7. 条件显示判断:');
  console.log('   公司名称字段是否显示:', validator.checkFieldVisible('companyName'));
  validator.setValue('hasCompany', false);
  console.log('   修改 hasCompany 为 false 后:');
  console.log('   公司名称字段是否显示:', validator.checkFieldVisible('companyName'));

  console.log('\n8. 重复值检测:');
  validator.setValue('phone', '13800138000');
  const validator2 = new SmartFormValidator();
  validator2.registerFields([
    { name: 'phone1', label: '手机号1', type: 'phone', unique: true },
    { name: 'phone2', label: '手机号2', type: 'phone', unique: true }
  ]);
  validator2.setValue('phone1', '13800138000');
  validator2.setValue('phone2', '13800138000');
  const dupResult = await validator2.validateAll();
  console.log('   重复值检测结果:', dupResult.summary.duplicateFields.length > 0 ? '发现重复' : '无重复');
  console.log('   重复字段:', dupResult.summary.duplicateFields);

  console.log('\n9. 批量清空状态:');
  validator.clearAllStatus();
  console.log('   清空后所有字段状态已重置');

  console.log('\n10. 首个错误定位:');
  validator.setValue('username', '');
  validator.setValue('realName', '');
  const errorResult = await validator.validateAll();
  const firstError = validator.getFirstError();
  console.log('   首个错误字段:', firstError?.fieldName);
  console.log('   错误信息:', firstError?.errors[0]?.message);

  console.log('\n11. 校验摘要 (用于埋点/客服排查):');
  const summary = validator.getSummary();
  if (summary) {
    console.log('   表单ID:', summary.formId);
    console.log('   错误总数:', summary.totalErrors);
    console.log('   警告总数:', summary.totalWarnings);
    console.log('   有错误的字段:', summary.fieldsWithErrors);
    console.log('   时间戳:', new Date(summary.timestamp).toLocaleString());
  }

  console.log('\n12. 历史校验摘要:');
  const storedSummaries = validator.getStoredSummaries(3);
  console.log('   最近3次校验记录数:', storedSummaries.length);

  console.log('\n=== 示例演示完成 ===');
}

demo().catch(console.error);
