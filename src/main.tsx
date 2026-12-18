import './styles/base.css'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { preload } from 'react-dom'
import { Preview } from './components/Preview'
import { Hero } from './sections/Hero'
import { SystemBoot } from './components/SystemBoot'
import { createBoot, type Entrance } from './store/boot'

function supportsWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
const supported = supportsWebGL()
if (supported)
  preload(import.meta.env.BASE_URL + 'models/air-tn.glb', {
    as: 'fetch',
    crossOrigin: 'anonymous',
  })

function Experience() {
  const [entrance, setEntrance] = useState<Entrance>('waiting')
  const [resources] = useState(() => createBoot(() => setEntrance('failed')))
  const [finished, setFinished] = useState(false)
  if (!supported || entrance === 'failed')
    return <Preview supported={supported} />
  return (
    <div className={finished ? 'experience active' : 'experience'}>
      <Hero resources={resources} entrance={entrance} blocked={!finished} />
      {!finished && (
        <SystemBoot
          resources={resources}
          enter={setEntrance}
          finish={setFinished}
        />
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Experience />)
