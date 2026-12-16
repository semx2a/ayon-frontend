# Settings editor

The RJSF form behind addon settings (studio, project and site), Anatomy, access groups and the Server page. The hosts own loading and saving. The editor draws a schema and its data, reports edits, and marks what changed.

## Quick way in

```mermaid
flowchart LR
  host["Host page<br/>(AddonSettingsPanel, AnatomyEditor...)"] -->|schema, formData, overrides, context| editor["SettingsEditor.jsx<br/>builds formContext"]
  editor --> rjsf["RJSF Form"]
  rjsf --> templates["FormTemplates/<br/>Field, Object, Array"]
  rjsf -->|by value type| widgets["Widgets/<br/>Text, Select, Checkbox, DateTime"]
  widgets -->|schema.widget| kinds["widgetKinds.ts<br/>+ widgetRegistry.ts"]
```

| You want to... | Go to |
| --- | --- |
| Add or change an input for a `widget` hint | `Widgets/widgetKinds.ts`, then `widgetRegistry.ts` and `SettingInputs.tsx` |
| Change how a widget saves its value | `Widgets/useSettingValue.ts` |
| Change the right-click menu of settings | `FormTemplates/settingMenu.ts` |
| Change which settings show at a level | `FormTemplates/settingsSchema.ts` (`isInScope`) |
| Change what the search hides | `FormTemplates/searchMatcher.ts`, `SearchHidden.tsx` |

## How a widget is spawned

1. **RJSF picks a widget by the value's type**, from the map in `SettingsEditor.jsx`.
   - string or number: `TextWidget`
   - enum, or a list of enums: `SelectWidget`
   - boolean: `CheckboxWidget`
   - `format: date-time`: `DateTimeWidget`
2. **The schema's `widget` hint refines it.** Each hint is read in one place.

| Hint | Read by | Draws |
| --- | --- | --- |
| *(none)* | `getTextInputKind` | a text or number field |
| `color` | `getTextInputKind` | a colour picker (`colorFormat`, `colorAlpha`) |
| `icon` | `getTextInputKind` | an icon picker |
| `label` | `getTextInputKind` | read-only text |
| `textarea` | `getTextInputKind` | an 8-row text area, or a code editor with `syntax` |
| `hierarchy` | `getTextInputKind` | a folder path field |
| `permission` (numbers) | `getTextInputKind` | three access level buttons |
| `sortable_multiselect` | `getSelectView` | an ordered multiselect |
| `switchbox` | `getSelectView` | one switch per option |
| `access` | `getFieldWidget` | the access dialog, in place of RJSF's own field for the whole object |

- A number keeps its number input whatever its hint, except `permission`.
- The Applications addon's profiles are ordered by their field id: they predate `sortable_multiselect`.
- `widgetKinds.ts` holds the decisions and loads no UI, so the unit tests cover it (`tests/unit/settingsSchema.spec.ts`). `widgetRegistry.ts` maps each kind to its component.

## How a widget saves

Every widget goes through `useSettingValue`:

- It edits a **copy** of the value, so typing does not redraw the form. Text and number fields save on blur and on Enter. Switches, dropdowns, colours, icons and dates save each change at once.
- `commit` writes the value to the form data. If the value differs from the saved one, it also marks the setting changed (`onSetChangedKeys`).
  - Lists compare in order, because a colour is a list of channels. Only a plain multiselect compares as a set (`equiv`).
  - The mark waits 100ms, so the hosts store the new form data first.
  - A setting is only ever marked, never unmarked here. The hosts clear the marks on save, revert and Clear.
- A value **never set** stays unset. Each widget shows its own default (`getDefaultValue`), and committing it untouched writes nothing.
- When the form data changes elsewhere, the copy follows it: a reload, Paste, a revert, or a list row reused for another item.
- Numbers are clamped into the schema's `minimum` and `maximum` on commit (`TextWidgetHelpers.ts`).

## Templates

- **`FieldTemplate`** draws a leaf (label and widget) or a list of records (a folding panel). Groups go on to `ObjectFieldTemplate`.
- **`ObjectFieldTemplate`** draws a group as a folding panel (`SettingsPanel.jsx`). Its `enabled` field moves into the header. A group with `layout` set to `compact`, `expanded` or `root` draws its fields without a panel.
- **`ArrayFieldTemplate`** draws list items with a drag handle and a delete button. Shift+Enter in an item adds the next one.
- **Scope.** A property out of the level being edited is not drawn (`getHiddenPropertyNames`). A frozen project bundle shows studio settings at project level, but never site ones.
- **Conditional enums** (`conditionalEnum`) show only the sibling fields named by their selected values.
- **Search** hides what does not match, but keeps it mounted (`SearchHidden`), so its state survives.

## Contracts with the hosts

The hosts pass these on `context`, and the editor adds them to `formContext`:

- `onSetChangedKeys([{ path, isChanged }])`, `onSetBreadcrumbs(path)`
- `onPinOverride`, `onRemoveOverride`, `onRemoveAllOverrides`, `onPasteValue`: the menu greys out an action that its host does not pass
- `getSettingMenuItems(path)`: items addons add to a setting's menu (`addonSettings.history` slot)
- `searchText`, `filterKeys`, `addonName`: the search state of addon settings
- `formTitle`, `headerProjectName`, `headerSiteId`, `headerVariant`: the title and badges of the root group. The project also resolves enums
- `includeStudioScope`: the project is frozen to its own bundle

## Markup the e2e tests use

Keep these. `tests/e2e/pages/SettingsEditor.ts` finds them.

- `.panel-header` and `.panel-toggler`
- `.panel[data-fieldid]` with `data-expanded`
- `[data-schema-id]` on every field and list
- the `add`, `delete` and `drag_indicator` buttons

## Gotchas

- Field ids repeat across addons (Maya, Nuke and Houdini all have `root_publish`). Look elements up inside the editor's own wrapper, never in the whole document.
- Classic panels keep their open state in the `expanded-settings-keys` session storage key. To open them in a check, write that key and dispatch a `session-storage` event: clicking them one by one flips them back.
- The unit test runner cannot load `@ynput/ayon-react-components`. Keep decisions that need tests in files without UI imports, like `widgetKinds.ts` and `settingsSchema.ts`.
