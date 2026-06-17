import { SmartFormValidator } from '../src/SmartFormValidator';
import { FieldConfig } from '../src/types';

describe('SmartFormValidator', () => {
  let validator: SmartFormValidator;

  beforeEach(() => {
    validator = new SmartFormValidator();
  });

  afterEach(() => {
    validator.destroy();
  });

  describe('字段注册', () => {
    it('应该正确注册单个字段', () => {
      const field: FieldConfig = {
        name: 'username',
        label: '用户名',
        type: 'text',
        required: true
      };

      validator.registerField(field);
      const registeredField = validator.getField('username');
      
      expect(registeredField).toBeDefined();
      expect(registeredField?.name).toBe('username');
      expect(registeredField?.required).toBe(true);
      expect(registeredField?.rules?.length).toBeGreaterThan(0);
    });

    it('应该正确注册多个字段', () => {
      const fields: FieldConfig[] = [
        { name: 'username', label: '用户名', type: 'text', required: true },
        { name: 'email', label: '邮箱', type: 'email', required: false }
      ];

      validator.registerFields(fields);
      
      expect(validator.getFields().length).toBe(2);
      expect(validator.getField('username')).toBeDefined();
      expect(validator.getField('email')).toBeDefined();
    });

    it('应该自动为字段类型添加默认规则', () => {
      const field: FieldConfig = {
        name: 'phone',
        label: '手机号',
        type: 'phone',
        required: true
      };

      validator.registerField(field);
      const registeredField = validator.getField('phone');
      
      expect(registeredField?.rules).toBeDefined();
      expect(registeredField?.rules?.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('自定义规则注册', () => {
    it('应该正确注册自定义规则', () => {
      validator.registerRule({
        name: 'customRule',
        validator: (value: string) => value === 'valid',
        defaultMessage: '值无效',
        defaultSeverity: 'error'
      });

      const field: FieldConfig = {
        name: 'testField',
        label: '测试字段',
        type: 'text',
        rules: [{ type: 'customRule' }]
      };

      validator.registerField(field);
      validator.setValue('testField', 'invalid');
      
      return validator.validateField('testField').then(result => {
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBe(1);
        expect(result.errors[0].rule).toBe('customRule');
      });
    });

    it('应该支持自定义规则返回字符串错误信息', () => {
      validator.registerRule({
        name: 'stringError',
        validator: () => '自定义错误信息'
      });

      const field: FieldConfig = {
        name: 'testField',
        label: '测试字段',
        type: 'text',
        defaultValue: 'test',
        rules: [{ type: 'stringError' }]
      };

      validator.registerField(field);
      
      return validator.validateField('testField').then(result => {
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toBe('自定义错误信息');
      });
    });
  });

  describe('值管理', () => {
    beforeEach(() => {
      validator.registerFields([
        { name: 'username', label: '用户名', type: 'text' },
        { name: 'email', label: '邮箱', type: 'email' }
      ]);
    });

    it('应该正确设置和获取单个字段值', () => {
      validator.setValue('username', 'testuser');
      expect(validator.getValue('username')).toBe('testuser');
    });

    it('应该正确设置多个字段值', () => {
      validator.setValues({
        username: 'testuser',
        email: 'test@example.com'
      });
      
      const values = validator.getValues();
      expect(values.username).toBe('testuser');
      expect(values.email).toBe('test@example.com');
    });

    it('应该返回值的深拷贝', () => {
      const objValue = { nested: 'value' };
      validator.setValue('username', objValue);
      
      const values = validator.getValues();
      values.username.nested = 'modified';
      
      expect(validator.getValue('username').nested).toBe('value');
    });
  });

  describe('字段校验', () => {
    it('应该正确校验必填字段', async () => {
      validator.registerField({
        name: 'requiredField',
        label: '必填字段',
        type: 'text',
        required: true
      });

      validator.setValue('requiredField', '');
      const result = await validator.validateField('requiredField');
      
      expect(result.valid).toBe(false);
      expect(result.errors.some(e => e.rule === 'required')).toBe(true);
    });

    it('应该正确校验姓名字段', async () => {
      validator.registerField({
        name: 'realName',
        label: '真实姓名',
        type: 'name',
        required: true
      });

      validator.setValue('realName', '张');
      let result = await validator.validateField('realName');
      expect(result.valid).toBe(false);

      validator.setValue('realName', '张三');
      result = await validator.validateField('realName');
      expect(result.valid).toBe(true);

      validator.setValue('realName', 'John Doe');
      result = await validator.validateField('realName');
      expect(result.valid).toBe(true);
    });

    it('应该正确校验手机号字段', async () => {
      validator.registerField({
        name: 'phone',
        label: '手机号',
        type: 'phone',
        required: true
      });

      validator.setValue('phone', '1234567890');
      let result = await validator.validateField('phone');
      expect(result.valid).toBe(false);

      validator.setValue('phone', '13800138000');
      result = await validator.validateField('phone');
      expect(result.valid).toBe(true);
    });

    it('应该正确校验邮箱字段', async () => {
      validator.registerField({
        name: 'email',
        label: '邮箱',
        type: 'email'
      });

      validator.setValue('email', 'invalid-email');
      let result = await validator.validateField('email');
      expect(result.valid).toBe(false);

      validator.setValue('email', 'test@example.com');
      result = await validator.validateField('email');
      expect(result.valid).toBe(true);
    });

    it('应该正确校验日期字段', async () => {
      validator.registerField({
        name: 'birthday',
        label: '出生日期',
        type: 'date',
        required: true
      });

      validator.setValue('birthday', '2023/01/01');
      let result = await validator.validateField('birthday');
      expect(result.valid).toBe(false);

      validator.setValue('birthday', '2023-13-01');
      result = await validator.validateField('birthday');
      expect(result.valid).toBe(false);

      validator.setValue('birthday', '2023-01-15');
      result = await validator.validateField('birthday');
      expect(result.valid).toBe(true);
    });

    it('应该正确校验金额字段', async () => {
      validator.registerField({
        name: 'amount',
        label: '金额',
        type: 'amount'
      });

      validator.setValue('amount', 'abc');
      let result = await validator.validateField('amount');
      expect(result.valid).toBe(false);

      validator.setValue('amount', '123.456');
      result = await validator.validateField('amount');
      expect(result.valid).toBe(false);

      validator.setValue('amount', '123.45');
      result = await validator.validateField('amount');
      expect(result.valid).toBe(true);
    });

    it('应该正确校验地址字段', async () => {
      validator.registerField({
        name: 'address',
        label: '地址',
        type: 'address'
      });

      validator.setValue('address', '北京');
      let result = await validator.validateField('address');
      expect(result.valid).toBe(false);

      validator.setValue('address', '北京市朝阳区某某街道123号');
      result = await validator.validateField('address');
      expect(result.valid).toBe(true);
    });

    it('应该正确校验多选项字段', async () => {
      validator.registerField({
        name: 'hobbies',
        label: '兴趣爱好',
        type: 'multiselect',
        required: true,
        rules: [{ type: 'multiselect', min: 2, max: 4 }]
      });

      validator.setValue('hobbies', ['reading']);
      let result = await validator.validateField('hobbies');
      expect(result.valid).toBe(false);

      validator.setValue('hobbies', ['reading', 'music', 'sports', 'travel', 'photography']);
      result = await validator.validateField('hobbies');
      expect(result.valid).toBe(false);

      validator.setValue('hobbies', ['reading', 'music', 'sports']);
      result = await validator.validateField('hobbies');
      expect(result.valid).toBe(true);
    });

    it('应该支持自定义校验函数', async () => {
      validator.registerField({
        name: 'custom',
        label: '自定义字段',
        type: 'text',
        rules: [{
          validator: (value) => value === 'valid' || '值必须是valid'
        }]
      });

      validator.setValue('custom', 'invalid');
      let result = await validator.validateField('custom');
      expect(result.valid).toBe(false);
      expect(result.errors[0].message).toBe('值必须是valid');

      validator.setValue('custom', 'valid');
      result = await validator.validateField('custom');
      expect(result.valid).toBe(true);
    });

    it('应该支持异步校验', async () => {
      validator.registerField({
        name: 'asyncField',
        label: '异步字段',
        type: 'text',
        rules: [{
          validator: async (value) => {
            await new Promise(resolve => setTimeout(resolve, 10));
            return value === 'async' || '异步校验失败';
          }
        }]
      });

      validator.setValue('asyncField', 'sync');
      const result = await validator.validateField('asyncField');
      expect(result.valid).toBe(false);
      expect(result.errors[0].message).toBe('异步校验失败');
    });
  });

  describe('重复值检测', () => {
    it('应该检测到重复值', async () => {
      validator.registerFields([
        { name: 'phone1', label: '手机号1', type: 'phone', unique: true },
        { name: 'phone2', label: '手机号2', type: 'phone', unique: true }
      ]);

      validator.setValue('phone1', '13800138000');
      validator.setValue('phone2', '13800138000');

      const result = await validator.validateAll();
      expect(result.summary.duplicateFields.length).toBe(2);
      expect(result.summary.duplicateFields).toContain('phone1');
      expect(result.summary.duplicateFields).toContain('phone2');
    });

    it('应该支持指定重复值检测范围', async () => {
      validator.registerFields([
        { name: 'email1', label: '邮箱1', type: 'email', unique: true, uniqueScope: ['email1', 'email2'] },
        { name: 'email2', label: '邮箱2', type: 'email', unique: true, uniqueScope: ['email1', 'email2'] },
        { name: 'email3', label: '邮箱3', type: 'email', unique: true, uniqueScope: ['email3'] }
      ]);

      validator.setValue('email1', 'test@example.com');
      validator.setValue('email2', 'test@example.com');
      validator.setValue('email3', 'test@example.com');

      const result = await validator.validateAll();
      expect(result.summary.duplicateFields).toContain('email1');
      expect(result.summary.duplicateFields).toContain('email2');
      expect(result.summary.duplicateFields).not.toContain('email3');
    });
  });

  describe('条件显示和禁用', () => {
    beforeEach(() => {
      validator.registerFields([
        { name: 'hasCompany', label: '是否有公司', type: 'custom', defaultValue: false },
        { 
          name: 'companyName', 
          label: '公司名称', 
          type: 'text',
          visible: (formData) => formData.hasCompany === true
        },
        {
          name: 'companyAddress',
          label: '公司地址',
          type: 'text',
          disabled: (formData) => !formData.hasCompany
        }
      ]);
    });

    it('应该正确判断字段可见性', () => {
      expect(validator.checkFieldVisible('companyName')).toBe(false);
      
      validator.setValue('hasCompany', true);
      expect(validator.checkFieldVisible('companyName')).toBe(true);
    });

    it('应该正确判断字段禁用状态', () => {
      expect(validator.checkFieldDisabled('companyAddress')).toBe(true);
      
      validator.setValue('hasCompany', true);
      expect(validator.checkFieldDisabled('companyAddress')).toBe(false);
    });

    it('不可见字段应该跳过校验', async () => {
      validator.setValue('companyName', '');
      validator.setValue('hasCompany', false);
      
      const result = await validator.validateField('companyName');
      expect(result.valid).toBe(true);
    });
  });

  describe('进度计算', () => {
    it('应该正确计算填写进度', () => {
      validator.registerFields([
        { name: 'field1', label: '字段1', type: 'text', required: true, group: 'group1' },
        { name: 'field2', label: '字段2', type: 'text', required: true, group: 'group1' },
        { name: 'field3', label: '字段3', type: 'text', required: false, group: 'group2', weight: 2 }
      ]);

      validator.setValue('field1', 'value1');
      
      const progress = validator.getProgress();
      expect(progress.totalFields).toBe(4);
      expect(progress.completedFields).toBe(1);
      expect(progress.percentage).toBe(25);
      expect(progress.byGroup.group1.percentage).toBe(50);
    });
  });

  describe('错误定位和分组统计', () => {
    beforeEach(() => {
      validator.registerFields([
        { name: 'username', label: '用户名', type: 'text', required: true, group: 'account' },
        { name: 'password', label: '密码', type: 'text', required: true, group: 'account' },
        { name: 'realName', label: '真实姓名', type: 'name', required: true, group: 'personal' }
      ]);
    });

    it('应该找到首个错误字段', async () => {
      validator.setValue('username', '');
      validator.setValue('password', '');
      validator.setValue('realName', '');
      
      await validator.validateAll();
      const firstError = validator.getFirstError();
      
      expect(firstError).toBeDefined();
      expect(firstError?.fieldName).toBe('username');
    });

    it('应该按分组统计未完成项', async () => {
      validator.setValue('username', 'user123');
      validator.setValue('password', '');
      validator.setValue('realName', '');
      
      await validator.validateAll();
      const incomplete = validator.getIncompleteByGroup();
      
      expect(incomplete.account).toContain('password');
      expect(incomplete.personal).toContain('realName');
    });
  });

  describe('状态管理', () => {
    beforeEach(() => {
      validator.registerFields([
        { name: 'field1', label: '字段1', type: 'text', required: true },
        { name: 'field2', label: '字段2', type: 'text', required: true }
      ]);
    });

    it('应该清空单个字段状态', async () => {
      validator.setValue('field1', '');
      await validator.validateField('field1');
      
      let result = validator.getFieldResult('field1');
      expect(result?.valid).toBe(false);
      
      validator.clearFieldStatus('field1');
      result = validator.getFieldResult('field1');
      expect(result?.valid).toBe(true);
      expect(result?.errors.length).toBe(0);
    });

    it('应该清空所有字段状态', async () => {
      validator.setValue('field1', '');
      validator.setValue('field2', '');
      await validator.validateAll();
      
      expect(Object.values(validator.getAllResults()).some(r => !r.valid)).toBe(true);
      
      validator.clearAllStatus();
      
      expect(Object.values(validator.getAllResults()).every(r => r.valid)).toBe(true);
    });

    it('应该重置表单到初始状态', () => {
      validator.registerField({
        name: 'fieldWithDefault',
        label: '带默认值字段',
        type: 'text',
        defaultValue: 'default'
      });

      validator.setValue('field1', 'value1');
      validator.setValue('fieldWithDefault', 'modified');
      
      validator.resetForm();
      
      expect(validator.getValue('field1')).toBeUndefined();
      expect(validator.getValue('fieldWithDefault')).toBe('default');
    });
  });

  describe('事件系统', () => {
    it('应该触发值变更事件', () => {
      const mockCallback = jest.fn();
      validator.registerField({ name: 'testField', label: '测试字段', type: 'text' });
      
      validator.on('valueChange', mockCallback);
      validator.setValue('testField', 'newValue');
      
      expect(mockCallback).toHaveBeenCalledWith({
        fieldName: 'testField',
        value: 'newValue'
      });
    });

    it('应该移除事件监听器', () => {
      const mockCallback = jest.fn();
      validator.registerField({ name: 'testField', label: '测试字段', type: 'text' });
      
      validator.on('valueChange', mockCallback);
      validator.off('valueChange', mockCallback);
      validator.setValue('testField', 'newValue');
      
      expect(mockCallback).not.toHaveBeenCalled();
    });
  });

  describe('校验摘要', () => {
    it('应该生成完整的校验摘要', async () => {
      const validatorWithId = new SmartFormValidator({ formId: 'test-form' });
      
      validatorWithId.registerFields([
        { name: 'username', label: '用户名', type: 'text', required: true },
        { name: 'email', label: '邮箱', type: 'email' }
      ]);

      validatorWithId.setValue('username', '');
      validatorWithId.setValue('email', 'invalid');
      
      await validatorWithId.validateAll();
      const summary = validatorWithId.getSummary();
      
      expect(summary).toBeDefined();
      expect(summary?.formId).toBe('test-form');
      expect(summary?.totalErrors).toBeGreaterThan(0);
      expect(summary?.fieldsWithErrors).toContain('username');
      expect(summary?.userReadableReport).toBeDefined();
      expect(summary?.suggestions.length).toBeGreaterThan(0);
      expect(summary?.formDataSnapshot).toBeDefined();
      
      validatorWithId.destroy();
    });

    it('应该存储历史校验摘要', async () => {
      const validatorWithPersist = new SmartFormValidator({
        formId: 'test-form',
        persistSummary: false
      });

      validatorWithPersist.registerField({
        name: 'testField',
        label: '测试字段',
        type: 'text',
        required: true
      });

      validatorWithPersist.setValue('testField', '');
      await validatorWithPersist.validateAll();
      
      validatorWithPersist.setValue('testField', 'value');
      await validatorWithPersist.validateAll();
      
      const summaries = validatorWithPersist.getStoredSummaries();
      expect(summaries.length).toBe(2);
      
      validatorWithPersist.clearStoredSummaries();
      expect(validatorWithPersist.getStoredSummaries().length).toBe(0);
      
      validatorWithPersist.destroy();
    });
  });

  describe('完整表单校验', () => {
    it('应该正确校验完整表单', async () => {
      validator.registerFields([
        { name: 'realName', label: '真实姓名', type: 'name', required: true, group: 'personal' },
        { name: 'phone', label: '手机号', type: 'phone', required: true, group: 'personal' },
        { name: 'email', label: '邮箱', type: 'email', group: 'account' },
        { name: 'amount', label: '金额', type: 'amount', required: true, group: 'financial',
          rules: [{ min: 100, max: 10000 }] }
      ]);

      validator.setValue('realName', '张三');
      validator.setValue('phone', '13800138000');
      validator.setValue('email', 'test@example.com');
      validator.setValue('amount', '5000');

      const result = await validator.validateAll();
      
      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
      expect(result.progress.percentage).toBe(100);
      expect(result.firstError).toBeUndefined();
    });

    it('应该按严重程度排序错误', async () => {
      validator.registerFields([
        {
          name: 'testField',
          label: '测试字段',
          type: 'text',
          rules: [
            { required: true, severity: 'blocker' },
            { minLength: 5, severity: 'error' }
          ]
        }
      ]);

      validator.setValue('testField', '');
      const result = await validator.validateAll();
      
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].severity).toBe('blocker');
    });
  });
});
