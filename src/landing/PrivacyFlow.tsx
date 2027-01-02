// Copyright (c) 2027 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useState } from 'react'
import { useInView } from './hooks'

/** What moves where. Video circles inside the school; only a summary leaves, and only with sync on. */
export default function PrivacyFlow() {
  const [sync, setSync] = useState(false)
  const [ref, inView] = useInView<HTMLDivElement>(0.3)
  return (
    <div className={'rt-flowmap' + (sync ? ' is-sync' : '') + (inView ? ' is-running' : '')} ref={ref}>
      <div className="rt-school">
        <b>Your school</b>
        <div className="rt-node">Cameras</div>
        <div className="rt-pipe" aria-hidden="true"><i /><i /><i /></div>
        <div className="rt-node">School PC</div>
      </div>
      <div className="rt-pipe rt-out" aria-hidden="true"><i /><i /></div>
      <div className="rt-node rt-web">Retra website<small>{sync ? 'Gets a summary, no video' : 'Gets nothing'}</small></div>
      <label className="rt-switch">
        <input type="checkbox" role="switch" checked={sync} onChange={event => setSync(event.target.checked)} />
        <span aria-hidden="true" />
        Website sync
      </label>
    </div>
  )
}
