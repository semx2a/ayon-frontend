import { Divider } from '@ynput/ayon-react-components'
import SettingsPanel from '../SettingsPanel'
import { useCreateContextMenu } from '@shared/containers/ContextMenu'

import { isEqual, kebabCase } from 'lodash'
import { $Any } from '@types'
import { FieldTemplateProps } from '@rjsf/utils'
import { CSS } from 'styled-components/dist/types'
import { matchesSearch } from './searchMatcher'
import { isInScope, isInsidePath } from './settingsSchema'
import SearchHidden from './SearchHidden'
import { buildSettingMenu } from './settingMenu'
import { getFieldWidget } from '../Widgets/widgetRegistry'
import clsx from 'clsx'

const arrayContainsArray = (arr1: $Any, arr2: $Any) => {
  return arr1.some((el: $Any) => isEqual(el, arr2))
}

function FieldTemplate(props: FieldTemplateProps) {
  const [contextMenu] = useCreateContextMenu([])

  // a field without a scope of its own (a list item) shows wherever its list does
  if (props.schema.scope !== undefined && !isInScope(props.schema.scope, props.formContext)) {
    return null
  }

  // without a title the divider is a plain line; any child, even a space, makes it a titled one
  const section = props.schema.section
  const divider = section && matchesSearch(props.formContext, props.id) && (
    <Divider>{section !== '---' ? section : undefined}</Divider>
  )

  // Object fields

  // a widget for the whole value draws a group as one field
  const FieldWidget = getFieldWidget(props.schema)
  if (props.schema.type === 'object' && !FieldWidget) {
    return (
      <>
        {divider}
        {props.children}
      </>
    )
  }

  // Solve overrides for lists and leaves

  const override = props.formContext.overrides ? props.formContext.overrides[props.id] : null
  const path = override?.path || []

  const fieldChanged = arrayContainsArray(props.formContext.changedKeys, path)
  const overrideLevel = fieldChanged ? 'edit' : override?.level || 'default'
  const labelStyle: CSS.Properties = override?.inGroup ? { fontStyle: 'italic' } : {}

  // Context menu, built when it opens

  const onContextMenu = (e: $Any) => {
    e.preventDefault()
    // what addons add for this setting (addonSettings.history slot)
    const addonItems = props.formContext.getSettingMenuItems?.(path) ?? []
    const menu = buildSettingMenu({
      formContext: props.formContext,
      path,
      override,
      overrideLevel,
      formData: props.formData,
    })
    contextMenu(e, [...addonItems, ...menu])
    if (props.formContext.onSetBreadcrumbs && path) props.formContext.onSetBreadcrumbs(path)
  }

  // Array fields

  if (
    props.schema.type === 'array' &&
    // @ts-ignore
    props.schema.items.type !== 'string' &&
    props.schema.layout !== 'compact'
  ) {
    const classes = []

    for (const changedPath of props.formContext.changedKeys) {
      if (isInsidePath(changedPath, path)) {
        classes.push('obj-override-edit')
        classes.push('group-changed')
        break
      }
    }

    if (!classes.includes('obj-override-edit')) classes.push(`obj-override-${overrideLevel}`)

    return (
      <SearchHidden matches={matchesSearch(props.formContext, props.id)} schemaId={props.id}>
        <SettingsPanel
          objId={props.id}
          title={props.schema.title}
          description={props.schema.description}
          className={classes.join(' ')}
          onClick={() => {
            if (props.formContext.onSetBreadcrumbs && path) props.formContext.onSetBreadcrumbs(path)
          }}
          onContextMenu={onContextMenu}
          currentId={props.formContext.currentId}
          layout={undefined}
          enabledToggler={undefined}
        >
          {props.children}
        </SettingsPanel>
      </SearchHidden>
    )
  }

  // Leaves

  const widgetClass =
    props.schema.type === 'array' && props.schema.layout === 'compact' && props.formData?.length
      ? 'left-border'
      : ''

  // do not show error for color widgets (they are declared as strings, but
  // contains arrays. The error is not relevant for the user)
  //
  // TODO: ignoring errors for now. Too many false positives
  const className = `form-inline-field`
  const classNameWrapper = `${className}-wrapper`
  // let className = `form-inline-field ${
  //   props.errors.props.errors && props.schema.widget !== 'color' ? 'error' : ''
  // }`
  const mainWidget = FieldWidget ? <FieldWidget {...props} /> : props.children

  const kebabLabel = kebabCase(props.label || '')

  return (
    <SearchHidden
      matches={matchesSearch(props.formContext, props.id)}
      schemaId={props.id}
      className={clsx(classNameWrapper, `${kebabLabel}-wrapper`)}
    >
      {divider}
      <div
        className={clsx(className, kebabLabel)}
        data-fieldid={props.id}
        onContextMenu={onContextMenu}
        data-tooltip={props.rawDescription}
        data-tooltip-delay={300}
        data-tooltip-as="markdown"
        data-tooltip-position="mouse"
      >
        {props.label && props.schema.title && (
          <div className={`form-inline-field-label ${overrideLevel}`}>
            <span
              onClick={() => {
                if (props.formContext.onSetBreadcrumbs) {
                  if (override?.path) props.formContext.onSetBreadcrumbs(override.path)
                }
              }}
              style={labelStyle}
            >
              <span className="label-text">{props.label}</span>
            </span>
          </div>
        )}

        <div className={`form-inline-field-widget ${widgetClass}`}>{mainWidget}</div>
      </div>
    </SearchHidden>
  )
}

export default FieldTemplate
