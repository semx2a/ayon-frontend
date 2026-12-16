import { useEffect, useState } from 'react'
import { isEqual } from 'lodash'
import { $Any } from '@types'
import { parseContext, updateChangedKeys } from '../helpers'

type SettingValueOptions = {
  /** How two values compare. Order counts by default: a colour is a list of channels */
  isSame?: (a: $Any, b: $Any) => boolean
}

/**
 * The value a settings widget edits, and how the widget saves it. The widget edits a copy,
 * so typing doesn't redraw the form, and `commit` writes it to the form data. A committed
 * value that differs from the saved one marks the setting changed.
 */
export const useSettingValue = (props: $Any, { isSame = isEqual }: SettingValueOptions = {}) => {
  const { originalValue, path } = parseContext(props)
  // stays unset (undefined) while the setting has no value: widgets show their own default
  const [value, setValue] = useState<$Any>(props.value)

  // the form data changed elsewhere: a reload, a paste, a revert, or a row reused for another item
  useEffect(() => {
    setValue((current: $Any) => (isSame(current, props.value) ? current : props.value))
  }, [props.value, isSame])

  const commit = (next: $Any = value) => {
    // shows a value the widget corrected on commit, such as a clamped number
    if (!isSame(next, value)) setValue(next)
    // an unset value committed untouched would write null or an empty value
    if (isSame(next, props.value) || (next == null && props.value == null)) return
    props.onChange(next)
    // after the form data, which the hosts read when they store the changed keys
    const isChanged = !isSame(next, originalValue)
    setTimeout(() => updateChangedKeys(props, isChanged, path), 100)
  }

  // the breadcrumbs follow the setting being edited
  const selectSetting = () => props.formContext?.onSetBreadcrumbs?.(path)
  const onFocus = (event: $Any) => {
    selectSetting()
    props.onFocus?.(event)
  }

  // outlines a saved value that this edit changed, not one still being typed
  const isChanged =
    originalValue !== undefined && isSame(value, props.value) && !isSame(props.value, originalValue)
  const changedStyle = isChanged ? { outline: '1px solid var(--color-changed)' } : {}

  return { value, setValue, commit, onFocus, selectSetting, originalValue, path, changedStyle }
}
