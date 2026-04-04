import { OverlayToaster, Position, type ToastProps, type Toaster } from '@blueprintjs/core'

let _toaster: Toaster | null = null

async function getToaster(): Promise<Toaster> {
  if (!_toaster) {
    _toaster = await OverlayToaster.createAsync({ position: Position.TOP_RIGHT })
  }
  return _toaster
}

export const AppToaster = {
  show: (props: ToastProps) => {
    getToaster().then((t) => t.show(props))
  },
}
