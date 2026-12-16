import { $Any } from '@types'
import { getDefaultValue } from '../helpers'
import { checkNumber, getNumberLimits } from './TextWidgetHelpers'
import { useSettingValue } from './useSettingValue'
import { getTextInput } from './widgetRegistry'

/** Strings and numbers. The input comes from the schema's type and `widget` hint (widgetKinds.ts) */
export const TextWidget = (props: $Any) => {
  const { schema } = props
  const { value, setValue, commit, onFocus, originalValue, changedStyle } = useSettingValue(props)
  const Input = getTextInput(schema)

  // blank or partly typed numbers become numbers within the schema's limits
  const isNumber = ['integer', 'number'].includes(schema.type)
  const save = (next: $Any = value) =>
    commit(isNumber ? checkNumber(originalValue, next, schema.type, getNumberLimits(schema)) : next)

  // Enter saves rather than submitting the form, except in a text area, where it adds a line
  const onKeyDown = (event: $Any) => {
    if (schema.widget === 'textarea' || event.key !== 'Enter') return
    event.preventDefault()
    event.stopPropagation()
    save()
  }

  return (
    <Input
      schema={schema}
      value={value}
      fallback={getDefaultValue(props)}
      onChange={setValue}
      commit={save}
      inputProps={{
        className: 'form-field',
        style: changedStyle,
        placeholder: schema.placeholder || '',
        disabled:
          schema.readonly || schema.disabled || (schema.fixedValue && schema.fixedValue === value),
        onFocus,
        onKeyDown,
        'data-tooltip': props.rawErrors?.length ? props.rawErrors.join('\n') : undefined,
      }}
    />
  )
}
