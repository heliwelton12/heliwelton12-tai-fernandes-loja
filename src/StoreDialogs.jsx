import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './store-dialogs.css'

export function CloseIcon() {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round">
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
}

export function CloseButton({ className = '', ...props }) {
  return <button type="button" className={`tf-close ${className}`} {...props}><CloseIcon /></button>
}

const Confirmation = createContext(null)
export const useConfirmation = () => useContext(Confirmation)

export function StoreDialogs({ children }) {
  const dialog = useRef(null)
  const pending = useRef(null)
  const [options, setOptions] = useState(null)

  function ask(title, message, action, cancel = 'Cancelar') {
    if (pending.current) return Promise.resolve(false)
    return new Promise(resolve => {
      pending.current = resolve
      setOptions({title, message, action, cancel})
    })
  }

  function finish(approved) {
    const resolve = pending.current
    if (!resolve) return
    pending.current = null
    dialog.current.close()
    setOptions(null)
    resolve(approved)
  }

  useEffect(() => {
    if (!options) return
    const el = dialog.current
    el.showModal()
    el.querySelector('.tf-keep').focus({preventScroll:true})
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = overflow }
  }, [options])

  return <Confirmation.Provider value={ask}>
    {children}
    {options && createPortal(
      <dialog className="tf-confirm" ref={dialog} aria-labelledby="tf-question" aria-describedby="tf-message"
        onCancel={e => { e.preventDefault(); finish(false) }}
        onClick={e => { if (e.target === e.currentTarget) finish(false) }}>
        <div className="tf-confirm-body">
          <CloseButton aria-label="Fechar confirmação" onClick={() => finish(false)} />
          <h2 id="tf-question">{options.title}</h2>
          <p id="tf-message">{options.message}</p>
          <div className="tf-confirm-actions">
            <button type="button" className="tf-keep" onClick={() => finish(false)}>{options.cancel}</button>
            <button type="button" className="tf-accept" onClick={() => finish(true)}>{options.action}</button>
          </div>
        </div>
      </dialog>, document.body)}
  </Confirmation.Provider>
}
