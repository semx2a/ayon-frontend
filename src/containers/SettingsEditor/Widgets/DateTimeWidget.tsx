import { DATE_FORMAT } from '@shared/util/formatDate'
import { InputDate } from '@ynput/ayon-react-components'

import { $Any } from '@types'
import { useSettingValue } from './useSettingValue'

// the setting stores an ISO date string
const toDate = (value: $Any) => {
  const date = value ? new Date(value) : undefined
  return date && !isNaN(date.getTime()) ? date : undefined
}

const DateTimeWidget = (props: $Any) => {
  const { value, commit, onFocus, selectSetting } = useSettingValue(props)

  const onChange = (date: Date) => {
    commit(date.toISOString())
    selectSetting()
  }

  const inputProps = {
    className: 'form-field',
    dateFormat: DATE_FORMAT,
    selected: toDate(value),
    onChange,
    onFocus,
  }

  // @ts-ignore
  return <InputDate {...inputProps} />
}

export { DateTimeWidget }
