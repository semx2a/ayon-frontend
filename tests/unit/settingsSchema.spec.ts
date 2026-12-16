import { expect, test } from '@playwright/test'
import {
  getHiddenPropertyNames,
  isInScope,
  isInsidePath,
} from '../../src/containers/SettingsEditor/FormTemplates/settingsSchema'
import {
  getSelectView,
  getTextInputKind,
} from '../../src/containers/SettingsEditor/Widgets/widgetKinds'

test.describe('isInsidePath', () => {
  const cases: [string, string[] | undefined, string[] | undefined, boolean][] = [
    ['the path itself', ['a', 'b'], ['a', 'b'], true],
    ['a child', ['a', 'b', 'c'], ['a', 'b'], true],
    ['a sibling with the same length', ['a', 'x'], ['a', 'b'], false],
    ['a parent of the path', ['a'], ['a', 'b'], false],
    ['anything inside the root', ['a'], undefined, true],
    ['no path inside a parent', undefined, ['a'], false],
  ]
  for (const [name, path, parent, expected] of cases) {
    test(name, () => expect(isInsidePath(path, parent)).toBe(expected))
  }
})

test.describe('isInScope', () => {
  const cases: [string, string[] | undefined, string | undefined, boolean, boolean][] = [
    ['no scope shows in studio', undefined, 'studio', false, true],
    ['no scope shows in project', undefined, 'project', false, true],
    ['no scope hides in site', undefined, 'site', false, false],
    ['studio only hides in project', ['studio'], 'project', false, false],
    ['studio only shows in a frozen project bundle', ['studio'], 'project', true, true],
    [
      'a site setting stays out of a frozen project bundle',
      ['studio', 'site'],
      'project',
      true,
      false,
    ],
    ['site only shows in site', ['site'], 'site', false, true],
    ['nothing shows without a level', ['studio'], undefined, false, false],
  ]
  for (const [name, scope, level, includeStudioScope, expected] of cases) {
    test(name, () => expect(isInScope(scope, { level, includeStudioScope })).toBe(expected))
  }
})

test.describe('getHiddenPropertyNames', () => {
  const studio = { level: 'studio' }

  test('hides properties out of the level being edited', () => {
    const schema = { properties: { shared: {}, local: { scope: ['site'] } } }
    expect(getHiddenPropertyNames(schema, {}, studio)).toEqual(['local'])
  })

  test('shows only the sibling a conditional enum selects', () => {
    const schema = {
      properties: { mode: { conditionalEnum: true, enum: ['a', 'b', 'c'] }, a: {}, b: {}, c: {} },
    }
    expect(getHiddenPropertyNames(schema, { mode: 'b' }, studio)).toEqual(['a', 'c'])
  })

  test('shows every sibling a multiselect conditional enum selects', () => {
    const schema = {
      properties: { modes: { conditionalEnum: true, items: { enum: ['a', 'b', 'c'] } } },
    }
    expect(getHiddenPropertyNames(schema, { modes: ['a', 'c'] }, studio)).toEqual(['b'])
    // nothing selected yet: no sibling shows
    expect(getHiddenPropertyNames(schema, {}, studio)).toEqual(['a', 'b', 'c'])
  })

  test('an enum without the conditional flag hides nothing', () => {
    const schema = { properties: { mode: { enum: ['a', 'b'] }, a: {}, b: {} } }
    expect(getHiddenPropertyNames(schema, { mode: 'a' }, studio)).toEqual([])
  })
})

test.describe('getTextInputKind', () => {
  const cases: [string, object, string][] = [
    ['a plain string', { type: 'string' }, 'text'],
    ['an unknown hint', { type: 'string', widget: 'sparkles' }, 'text'],
    ['an integer', { type: 'integer' }, 'number'],
    ['a number keeps its input whatever the hint', { type: 'number', widget: 'color' }, 'number'],
    ['a permission level', { type: 'integer', widget: 'permission' }, 'permission'],
    ['a colour', { type: 'string', widget: 'color' }, 'color'],
    ['an icon', { type: 'string', widget: 'icon' }, 'icon'],
    ['a read-only label', { type: 'string', widget: 'label' }, 'label'],
    ['a folder path', { type: 'string', widget: 'hierarchy' }, 'hierarchy'],
    ['a text area', { type: 'string', widget: 'textarea' }, 'textarea'],
    ['a text area with a syntax', { type: 'string', widget: 'textarea', syntax: 'json' }, 'code'],
    ['a syntax without a text area', { type: 'string', syntax: 'json' }, 'text'],
  ]
  for (const [name, schema, expected] of cases) {
    test(name, () => expect(getTextInputKind(schema)).toBe(expected))
  }
})

test.describe('getSelectView', () => {
  const appsId = 'root_applications_profiles_0_applications'
  const cases: [string, object, string, boolean, string][] = [
    ['a single value', { widget: 'switchbox' }, 'root_x', false, 'dropdown'],
    ['a plain multiselect', {}, 'root_x', true, 'dropdown'],
    ['a sortable multiselect', { widget: 'sortable_multiselect' }, 'root_x', true, 'ordered'],
    [
      'a sortable hint on a single value',
      { widget: 'sortable_multiselect' },
      'root_x',
      false,
      'dropdown',
    ],
    ["the Applications addon's profiles", {}, appsId, true, 'ordered'],
    ['a field that only starts like them', {}, `${appsId}_extra`, true, 'dropdown'],
    ['switches', { widget: 'switchbox' }, 'root_x', true, 'switchbox'],
  ]
  for (const [name, schema, id, multiple, expected] of cases) {
    test(name, () => expect(getSelectView(schema, id, multiple)).toBe(expected))
  }
})
