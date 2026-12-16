import { InputSwitch } from '@ynput/ayon-react-components'

import { getDefaultValue } from '../helpers'
import { $Any } from '@types'
import { useSettingValue } from './useSettingValue'

const CheckboxWidget = function (props: $Any) {
  const { value, commit, selectSetting } = useSettingValue(props)
  const checked = value ?? getDefaultValue(props)

  const onChange = (e: $Any) => {
    commit(e.target.checked)
    selectSetting()
  }

  return (
    <span>
      <InputSwitch checked={checked || false} onChange={onChange} />
    </span>
  )
}

export { CheckboxWidget }
