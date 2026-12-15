import './styles/base.css'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Hero } from './sections/Hero'
import { SystemBoot } from './components/SystemBoot'
import { createBoot, type Entrance } from './store/boot'

function Experience() {
  const [resources] = useState(createBoot)
  const [entrance, setEntrance] = useState<Entrance>('waiting')
  const [finished, setFinished] = useState(false)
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
