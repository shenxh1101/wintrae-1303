import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SmartFormValidator, FieldConfig, FieldValidationResult } from '../src';

interface SmartFormProps {
  fields: FieldConfig[];
  onSubmit?: (values: Record<string, any>, isValid: boolean) => void;
  onChange?: (values: Record<string, any>) => void;
  formId?: string;
}

export const SmartForm: React.FC<SmartFormProps> = ({
  fields,
  onSubmit,
  onChange,
  formId
}) => {
  const validatorRef = useRef<SmartFormValidator | null>(null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, FieldValidationResult>>({});
  const [progress, setProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const validator = new SmartFormValidator({
      formId,
      validateOnBlur: true,
      validateOnChange: true,
      persistSummary: true
    });

    validator.registerFields(fields);

    validator.on('fieldValidated', (result: FieldValidationResult) => {
      setErrors(prev => ({
        ...prev,
        [result.fieldName]: result
      }));
      setProgress(validator.getProgress().percentage);
    });

    validator.on('valueChange', ({ fieldName, value }) => {
      setValues(prev => ({
        ...prev,
        [fieldName]: value
      }));
      onChange?.(validator.getValues());
    });

    const initialValues: Record<string, any> = {};
    fields.forEach(field => {
      if (field.defaultValue !== undefined) {
        initialValues[field.name] = field.defaultValue;
      }
    });
    setValues(initialValues);

    validatorRef.current = validator;

    return () => {
      validator.destroy();
    };
  }, [fields, formId, onChange]);

  const handleChange = useCallback((fieldName: string, value: any) => {
    if (!validatorRef.current) return;
    validatorRef.current.setValue(fieldName, value);
    validatorRef.current.validateOnEvent(fieldName, 'change');
  }, []);

  const handleBlur = useCallback((fieldName: string) => {
    if (!validatorRef.current) return;
    validatorRef.current.validateOnEvent(fieldName, 'blur');
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatorRef.current || isSubmitting) return;

    setIsSubmitting(true);
    const result = await validatorRef.current.validateAll();
    
    setErrors(result.fields);
    setProgress(result.progress.percentage);

    if (result.firstError) {
      const element = document.getElementById(`field-${result.firstError.fieldName}`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element?.focus();
    }

    onSubmit?.(validatorRef.current.getValues(), result.valid);
    setIsSubmitting(false);
  }, [isSubmitting, onSubmit]);

  const handleReset = useCallback(() => {
    if (!validatorRef.current) return;
    validatorRef.current.resetForm();
    const initialValues: Record<string, any> = {};
    fields.forEach(field => {
      if (field.defaultValue !== undefined) {
        initialValues[field.name] = field.defaultValue;
      }
    });
    setValues(initialValues);
    setErrors({});
    setProgress(0);
  }, [fields]);

  const renderField = (field: FieldConfig) => {
    const validator = validatorRef.current;
    if (!validator) return null;

    if (!validator.checkFieldVisible(field.name)) return null;
    const isDisabled = validator.checkFieldDisabled(field.name);
    const fieldResult = errors[field.name];

    const hasError = fieldResult && !fieldResult.valid;
    const hasWarning = fieldResult && fieldResult.warnings.length > 0;

    return (
      <div
        key={field.name}
        className={`form-field ${hasError ? 'has-error' : ''} ${hasWarning ? 'has-warning' : ''}`}
        style={{ marginBottom: '16px' }}
      >
        <label htmlFor={`field-${field.name}`} style={{ display: 'block', marginBottom: '4px' }}>
          {field.label}
          {field.required && <span style={{ color: 'red', marginLeft: '4px' }}>*</span>}
        </label>

        {field.type === 'multiselect' ? (
          <div>
            {field.options?.map(option => (
              <label key={option.value} style={{ display: 'block', margin: '4px 0' }}>
                <input
                  type="checkbox"
                  id={`field-${field.name}-${option.value}`}
                  name={field.name}
                  value={option.value}
                  checked={(values[field.name] || []).includes(option.value)}
                  onChange={(e) => {
                    const currentValues = values[field.name] || [];
                    const newValues = e.target.checked
                      ? [...currentValues, option.value]
                      : currentValues.filter((v: any) => v !== option.value);
                    handleChange(field.name, newValues);
                  }}
                  onBlur={() => handleBlur(field.name)}
                  disabled={isDisabled}
                  style={{ marginRight: '8px' }}
                />
                {option.label}
              </label>
            ))}
          </div>
        ) : field.type === 'date' ? (
          <input
            type="date"
            id={`field-${field.name}`}
            value={values[field.name] || ''}
            onChange={(e) => handleChange(field.name, e.target.value)}
            onBlur={() => handleBlur(field.name)}
            disabled={isDisabled}
            placeholder={field.placeholder}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: `1px solid ${hasError ? '#f44336' : hasWarning ? '#ff9800' : '#ccc'}`,
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        ) : field.type === 'amount' || field.type === 'number' ? (
          <input
            type="number"
            id={`field-${field.name}`}
            value={values[field.name] || ''}
            onChange={(e) => handleChange(field.name, e.target.value)}
            onBlur={() => handleBlur(field.name)}
            disabled={isDisabled}
            placeholder={field.placeholder}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: `1px solid ${hasError ? '#f44336' : hasWarning ? '#ff9800' : '#ccc'}`,
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        ) : field.type === 'custom' && typeof values[field.name] === 'boolean' ? (
          <input
            type="checkbox"
            id={`field-${field.name}`}
            checked={values[field.name] || false}
            onChange={(e) => handleChange(field.name, e.target.checked)}
            onBlur={() => handleBlur(field.name)}
            disabled={isDisabled}
            style={{ width: '18px', height: '18px' }}
          />
        ) : (
          <input
            type="text"
            id={`field-${field.name}`}
            value={values[field.name] || ''}
            onChange={(e) => handleChange(field.name, e.target.value)}
            onBlur={() => handleBlur(field.name)}
            disabled={isDisabled}
            placeholder={field.placeholder}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: `1px solid ${hasError ? '#f44336' : hasWarning ? '#ff9800' : '#ccc'}`,
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        )}

        {fieldResult && (
          <div style={{ marginTop: '4px' }}>
            {fieldResult.errors.map((error, index) => (
              <div
                key={`error-${index}`}
                style={{ color: '#f44336', fontSize: '12px' }}
              >
                {error.message}
              </div>
            ))}
            {fieldResult.warnings.map((warning, index) => (
              <div
                key={`warning-${index}`}
                style={{ color: '#ff9800', fontSize: '12px' }}
              >
                {warning.message}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const groups = Array.from(new Set(fields.map(f => f.group || 'default')));

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontWeight: 'bold' }}>填写进度</span>
          <span>{progress}%</span>
        </div>
        <div style={{ width: '100%', height: '8px', backgroundColor: '#e0e0e0', borderRadius: '4px' }}>
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: progress === 100 ? '#4caf50' : '#2196f3',
              borderRadius: '4px',
              transition: 'width 0.3s ease'
            }}
          />
        </div>
      </div>

      {groups.map(group => (
        <div key={group} style={{ marginBottom: '24px' }}>
          {group !== 'default' && (
            <h3 style={{ marginBottom: '16px', color: '#333' }}>{group}</h3>
          )}
          {fields
            .filter(f => (f.group || 'default') === group)
            .map(field => renderField(field))}
        </div>
      ))}

      <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            flex: 1,
            padding: '12px 24px',
            backgroundColor: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            fontSize: '16px',
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            opacity: isSubmitting ? 0.7 : 1
          }}
        >
          {isSubmitting ? '提交中...' : '提交表单'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={isSubmitting}
          style={{
            padding: '12px 24px',
            backgroundColor: '#f5f5f5',
            color: '#333',
            border: '1px solid #ccc',
            borderRadius: '4px',
            fontSize: '16px',
            cursor: 'pointer'
          }}
        >
          重置
        </button>
      </div>
    </form>
  );
};

export default SmartForm;
