import React from 'react'
import { CodeEditor } from '@shared/components/CodeEditor'
import { getDefaultValue } from '../helpers'
import { $Any } from '@types'
import {
  Button,
  InputColor,
  InputNumber,
  InputText,
  InputTextarea,
} from '@ynput/ayon-react-components'
import { IconWidget } from './IconWidget'

import { CodeEditorWrapper } from '../SettingsEditor.styled'
import { checkNumber, getNumberLimits, getNumberStep } from './TextWidgetHelpers'
import { useSettingValue } from './useSettingValue'

type PermissionWidgetProps = {
  value: number
  setValue: (value: number) => void
}

const SettingsCodeEditor = (props: $Any) => {
  return (
    <CodeEditorWrapper>
      <CodeEditor {...props} />
    </CodeEditorWrapper>
  )
}

const PermissionWidget: React.FC<PermissionWidgetProps> = ({ value, setValue }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'row', gap: 6 }}>
      <Button
        label="No access"
        onClick={() => setValue(0)}
        variant={!value ? 'danger' : 'surface'}
      />
      <Button
        label="Read only"
        onClick={() => setValue(1)}
        variant={value === 1 ? 'filled' : 'surface'}
      />
      <Button
        label="Read & Write"
        onClick={() => setValue(2)}
        variant={value === 2 ? 'tertiary' : 'surface'}
      />
    </div>
  )
}

export const TextWidget = (props: $Any) => {
  const {
    value,
    setValue: onChange,
    commit,
    onFocus,
    originalValue,
    changedStyle,
  } = useSettingValue(props)

  // blank or partly typed numbers become numbers within the schema's limits
  const onChangeCommit = (type?: $Any) => {
    const isNumber = ['integer', 'number'].includes(type)
    commit(
      isNumber ? checkNumber(originalValue, value, type, getNumberLimits(props.schema)) : value,
    )
  }

  const tooltip = []
  if (props.rawErrors?.length) {
    for (const err of props.rawErrors) tooltip.push(err)
  }

  let Input = null
  const opts: $Any = {
    placeholder: props.schema?.placeholder || '',
    disabled:
      props.schema.readonly ||
      props.schema.disabled ||
      (props.schema.fixedValue && props.schema.fixedValue === value),
  }

  //
  // Numeric input
  //

  if (['integer', 'number'].includes(props.schema.type)) {
    if (props.schema.widget === 'permission') {
      Input = PermissionWidget
      opts.value = value || 0
      // saved at once: the buttons hold no typing to wait for
      opts.setValue = commit
    } else {
      Input = InputNumber
      opts.value = value !== null && value !== undefined ? value : getDefaultValue(props)
      const { min, max } = getNumberLimits(props.schema)
      opts.min = min
      opts.max = max
      opts.step = getNumberStep(props.schema)
      // Not valid props - causing flooing of console
      // opts.showButtons = true
      // opts.useGrouping = false
      opts.onBlur = () => onChangeCommit(props.schema.type)
      opts.onChange = (e: $Any) => {
        // ensure that the value is a number. decimal points are allowed
        // but no other characters
        // use regex to check if the value is a number
        if (!/^-?\d*\.?\d*$/.test(e.target.value)) return
        onChange(e.target.value)
      }
    }
  } else if (props.schema.widget === 'color') {
    //
    // Color picker
    //
    Input = InputColor
    opts.value = value !== null && value !== undefined ? value : getDefaultValue(props)
    opts.format = props.schema.colorFormat || 'hex'
    opts.alpha = props.schema.colorAlpha || false
    // saved at once, like a dropdown
    opts.onChange = (e: $Any) => commit(e.target.value)
  } else if (props.schema.widget === 'icon') {
    Input = IconWidget

    opts.value = value ? [value] : []
    opts.onChange = (e: $Any) => commit(e[0])
  } else if (props.schema.widget === 'label') {
    Input = InputText
    opts.value = value || ''
    opts.disabled = true
    opts.onChange = (e: $Any) => {
      onChange(e.target.value)
    }
  } else if (props.schema.widget === 'textarea' && props.schema.syntax) {
    Input = SettingsCodeEditor
    opts.wrap = 'false'
    opts.value = value || ''
    opts.language = props.schema.syntax || 'plaintext'
    opts.onBlur = onChangeCommit
    opts.onChange = (e: $Any) => {
      onChange(e.target.value)
    }
  } else if (props.schema.widget === 'textarea') {
    //
    // Textarea
    //
    Input = InputTextarea
    opts.rows = 8
    opts.value = value || ''
    opts.onBlur = onChangeCommit
    opts.onChange = (e: $Any) => {
      onChange(e.target.value)
    }
  } else if (props.schema.widget === 'hierarchy') {
    //const projectName = props.formContext?.headerProjectName
    Input = InputText
    opts.value = value || ''
    opts.onBlur = onChangeCommit
    opts.placeholder = `/path/to/folder`
    opts.onChange = (e: $Any) => {
      onChange(e.target.value)
    }
  } else {
    // Default text input
    Input = InputText
    opts.value = value !== null && value !== undefined ? value : getDefaultValue(props)
    opts.onBlur = onChangeCommit
    opts.onChange = (e: $Any) => {
      onChange(e.target.value)
    }
  }

  const isMultilineWidget = props.schema.widget === 'textarea'

  // Disable propagation of enter key
  // to prevent form submission. Just commit the change instead.
  opts.onKeyDown = (e: $Any) => {
    // Multiline settings fields need Enter to insert a newline. This also covers
    // syntax-highlighted textarea widgets, which do not render InputTextarea.
    if (isMultilineWidget) return
    if (e.keyCode === 13) {
      e.preventDefault()
      e.stopPropagation()
      onChangeCommit(props.schema.type)
    }
  }

  return (
    <Input
      className={`form-field`}
      onFocus={onFocus}
      data-tooltip={tooltip?.length ? tooltip.join('\n') : undefined}
      {...opts}
      style={changedStyle}
    />
  )
}
