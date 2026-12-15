import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Hero } from './sections/Hero'
import { SystemBoot } from './components/SystemBoot'
import { createBoot, type Entrance } from './store/boot'
import './styles/base.css'

function Experience() {
  const [resources] = useState(createBoot)
  const [entrance, setEntrance] = useState<Entrance>('waiting')
  const [finished, setFinished] = useState(false)
  return (
    <>
      <Hero resources={resources} entrance={entrance} blocked={!finished} />
      {!finished && (
        <SystemBoot
          resources={resources}
          enter={setEntrance}
          finish={setFinished}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Experience />)
