import { CodeEditor } from '@shared/components/CodeEditor'
import {
  Button,
  InputColor,
  InputNumber,
  InputText,
  InputTextarea,
} from '@ynput/ayon-react-components'
import { $Any } from '@types'
import { IconWidget } from './IconWidget'
import { CodeEditorWrapper } from '../SettingsEditor.styled'
import { getNumberLimits, getNumberStep } from './TextWidgetHelpers'

/** What `TextWidget` hands every input */
export type SettingInputProps = {
  schema: $Any
  /** The widget's copy of the value: unset while the setting has none */
  value: $Any
  /** Shown while the setting has no value */
  fallback: $Any
  /** Edits the copy, for inputs that save when typing ends */
  onChange: (value: $Any) => void
  /** Saves a value, or the copy when given none */
  commit: (value?: $Any) => void
  /** Passed on to the input element: class, style, placeholder, focus and key handlers */
  inputProps: $Any
}

const typedValue = (event: $Any) => event.target.value

// inputs that save when typing ends: on blur, and on Enter (TextWidget)

export const TextInput = ({ value, fallback, onChange, commit, inputProps }: SettingInputProps) => (
  <InputText
    {...inputProps}
    value={value ?? fallback}
    onBlur={() => commit()}
    onChange={(e: $Any) => onChange(typedValue(e))}
  />
)

export const HierarchyInput = ({ value, onChange, commit, inputProps }: SettingInputProps) => (
  <InputText
    {...inputProps}
    value={value || ''}
    placeholder="/path/to/folder"
    onBlur={() => commit()}
    onChange={(e: $Any) => onChange(typedValue(e))}
  />
)

export const LabelInput = ({ value, inputProps }: SettingInputProps) => (
  <InputText {...inputProps} value={value || ''} disabled readOnly />
)

const TEXTAREA_ROWS: $Any = { rows: 8 }

export const TextareaInput = ({ value, onChange, commit, inputProps }: SettingInputProps) => (
  <InputTextarea
    {...inputProps}
    {...TEXTAREA_ROWS}
    value={value || ''}
    onBlur={() => commit()}
    onChange={(e: $Any) => onChange(typedValue(e))}
  />
)

export const CodeInput = ({ schema, value, onChange, commit, inputProps }: SettingInputProps) => (
  <CodeEditorWrapper>
    <CodeEditor
      {...inputProps}
      wrap="false"
      value={value || ''}
      language={schema.syntax || 'plaintext'}
      onBlur={() => commit()}
      onChange={(e: $Any) => onChange(typedValue(e))}
    />
  </CodeEditorWrapper>
)

export const NumberInput = ({
  schema,
  value,
  fallback,
  onChange,
  commit,
  inputProps,
}: SettingInputProps) => {
  const { min, max } = getNumberLimits(schema)
  return (
    <InputNumber
      {...inputProps}
      value={value ?? fallback}
      min={min}
      max={max}
      step={getNumberStep(schema)}
      onBlur={() => commit()}
      onChange={(e: $Any) => {
        // digits, one decimal point and a leading minus: other characters are not typed in
        if (/^-?\d*\.?\d*$/.test(typedValue(e))) onChange(typedValue(e))
      }}
    />
  )
}

// inputs that save every change at once: there is no typing to wait for

export const ColorInput = ({ schema, value, fallback, commit, inputProps }: SettingInputProps) => (
  <InputColor
    {...inputProps}
    value={value ?? fallback}
    format={schema.colorFormat || 'hex'}
    alpha={schema.colorAlpha || false}
    onChange={(e: $Any) => commit(typedValue(e))}
  />
)

export const IconInput = ({ value, commit, inputProps }: SettingInputProps) => (
  <IconWidget
    {...inputProps}
    value={value ? [value] : []}
    onChange={(icons: $Any) => commit(icons[0])}
  />
)

export const PermissionInput = ({ value, commit }: SettingInputProps) => (
  <div style={{ display: 'flex', flexDirection: 'row', gap: 6 }}>
    <Button label="No access" onClick={() => commit(0)} variant={!value ? 'danger' : 'surface'} />
    <Button
      label="Read only"
      onClick={() => commit(1)}
      variant={value === 1 ? 'filled' : 'surface'}
    />
    <Button
      label="Read & Write"
      onClick={() => commit(2)}
      variant={value === 2 ? 'tertiary' : 'surface'}
    />
  </div>
)
