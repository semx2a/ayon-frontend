import { useMemo } from 'react'
import { Dropdown } from '@ynput/ayon-react-components'

import { equiv } from '../helpers'
import { useSettingValue } from './useSettingValue'
import { $Any } from '@types'
import type { EnumItem } from '@shared/api/generated/attributes'
import styled from 'styled-components'
import OrderedListWidget from './OrderedListWidget'
import { SwitchboxWidget } from './SwitchboxWidget'
import { getSelectView, isOrderedSelect } from './widgetKinds'
import { isEqual } from 'lodash'
import { useAttributeEnumOptions } from '@shared/hooks/useAttributeEnumOptions'
import {
  getEnumErrorText,
  getSelectableEnumItems,
  toDropdownErrorText,
} from '@shared/util/attributeEnum'
import {
  EnumDropdownItem,
  toEnumDropdownOption,
  type EnumDropdownOption,
} from '@components/EnumDropdownItem'

const StyledDropdown = styled(Dropdown)`
  max-width: 800px;
  button > div > div:has(span) {
    width: 0;
  }
`

type SelectOption = EnumDropdownOption

const SelectWidget = (props: $Any) => {
  const view = getSelectView(props.schema, props.id, props.multiple)

  const enumResolverName = props.schema && props.schema['x-enum-resolver']
  const enumResolverSettings = props.schema && props.schema['x-enum-resolver-settings']

  const enumResolverData = useMemo(
    () => (enumResolverName ? { enumResolver: enumResolverName, enumResolverSettings } : undefined),
    [enumResolverName, enumResolverSettings],
  )

  // Project/site scoped settings must always resolve enums with a project_name; if it
  // is not known yet, wait rather than fetching studio-wide (and possibly wrong) options.
  const settingsLevel = props.formContext?.level
  const headerProjectName = props.formContext?.headerProjectName
  const requiresProjectScope = settingsLevel === 'project' || settingsLevel === 'site'

  const {
    options: resolvedEnumOptions,
    isLoading: isEnumOptionsLoading,
    isError: isEnumOptionsError,
    errorMessage: enumOptionsErrorMessage,
  } = useAttributeEnumOptions(enumResolverData, {
    projectName: headerProjectName,
    skip: !enumResolverName || (requiresProjectScope && !headerProjectName),
  })

  const enumOptionsError = isEnumOptionsError
    ? getEnumErrorText(enumOptionsErrorMessage)
    : undefined

  // the order of a sortable multiselect is part of its value
  const {
    value: storedValue,
    commit,
    onFocus,
    changedStyle,
  } = useSettingValue(props, {
    // a plain multiselect is a set: picking the same options in another order is no change
    isSame:
      props.multiple && !isOrderedSelect(props.schema, props.id, props.multiple) ? equiv : isEqual,
  })
  // a setting without a value shows its default
  const value: string[] | string =
    storedValue ?? (props.schema['default'] || (props.multiple ? [] : ''))

  // Resolver enums are fetched; static and function enums send their items in the schema.
  // Older servers send only enumLabels, so fall back to the plain enum values then.
  const schemaEnumItems: EnumItem[] | undefined = props.schema?.enumItems
  let options: SelectOption[]
  if (enumResolverName || schemaEnumItems) {
    // icon/color are rendered natively by Dropdown's default item/value templates.
    const enumItems = enumResolverName ? resolvedEnumOptions : schemaEnumItems || []
    const selectedValues = Array.isArray(value) ? value : [value]
    options = getSelectableEnumItems(enumItems, selectedValues).map(toEnumDropdownOption)
  } else {
    const enumLabels = props.schema?.enumLabels || {}
    options = []
    for (const opt of props.options.enumOptions) {
      const _value = opt.value
      const label = enumLabels[_value] || _value
      options.push({ label, value: _value })
    }
  }

  // Only pay for the custom item template when an option actually has an image icon;
  // otherwise the library's own material-symbols item rendering is used as-is.
  const hasImageIcon = options.some((opt) => opt.img)
  const itemTemplate = hasImageIcon
    ? (
        option: $Any,
        isActive: boolean,
        isSelected: boolean,
        _index: number,
        mixedSelected: string[],
      ) => (
        <EnumDropdownItem
          option={option}
          isActive={isActive}
          isSelected={isSelected}
          mixedSelected={mixedSelected}
          multiSelect={props.multiple}
        />
      )
    : undefined

  const tooltip = []
  if (props.rawErrors) {
    for (const err of props.rawErrors) tooltip.push(err)
  }

  const renderableValue = (props.multiple ? value : [value]) as string[]

  // every value of a multiselect, for when they don't fit (in the order the dropdown shows them)
  const valueTooltip =
    props.multiple && Array.isArray(value) && value.length > 1
      ? options
          .filter((opt) => value.includes(opt.value))
          .map((opt) => opt.label)
          .join(', ')
      : undefined

  const placeholder = enumOptionsError
    ? 'Could not load options'
    : isEnumOptionsLoading
    ? 'Loading options...'
    : props.schema?.placeholder
  const disabled = props.schema?.disabled || isEnumOptionsLoading

  if (view === 'ordered') {
    return (
      <OrderedListWidget
        value={(value as string[]) || []}
        options={options}
        onChange={commit}
        placeholder={placeholder}
        disabled={disabled}
        dropdownProps={{ error: toDropdownErrorText(enumOptionsError), itemTemplate }}
      />
    )
  }

  if (view === 'switchbox') {
    return (
      <SwitchboxWidget
        options={options}
        value={value}
        onSelectionChange={commit}
        message={enumOptionsError || (isEnumOptionsLoading ? 'Loading options...' : undefined)}
      />
    )
  }

  return (
    <StyledDropdown
      widthExpand
      options={options}
      value={renderableValue}
      // @ts-ignore
      onSelectionChange={props.multiple ? commit : (e) => commit(e[0])}
      onBlur={props.onBlur}
      onFocus={onFocus}
      placeholder={placeholder}
      error={toDropdownErrorText(enumOptionsError)}
      itemTemplate={itemTemplate}
      className={`form-field`}
      multiSelect={props.multiple}
      style={changedStyle}
      disabled={disabled}
      onSelectAll={
        props.multiple && options.length > 10
          ? () => commit(options.map((opt) => opt.value))
          : undefined
      }
      // without icons the values are one comma separated text, cut with an ellipsis
      valueIconMode={options.some((opt) => opt.icon) ? 'all' : undefined}
      data-tooltip={valueTooltip}
    />
  )
}

export { SelectWidget }
