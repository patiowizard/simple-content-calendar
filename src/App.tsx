import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, CalendarDays, CircleHelp, Link2, Plus, X } from 'lucide-react'
import { Landing } from './pages/Landing'
import { Calendar } from './pages/Calendar'

function Help({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <article>
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        <h2>How it works</h2>
        <h3>
          <CalendarDays /> Name your calendar
        </h3>
        <p>
          Type a name and create a calendar. Bookmark its link so you can get back to it without an
          account.
        </p>
        <h3>
          <Plus /> Plan your posts
        </h3>
        <p>
          Type into a day. Add a script link, assign a person and set a deadline. Press Enter or leave a
          field to save.
        </p>
        <h3>
          <ArrowRight /> Move things around
        </h3>
        <p>
          Drag a handle to shift a day and push later posts forward. Drop on + to share a date. Use the
          row menu to move a single post or set it aside.
        </p>
        <h3>
          <Link2 /> Share the link
        </h3>
        <p>Anyone with the link can edit your calendar live. Only share it with people you trust.</p>
      </article>
    </dialog>
  )
}

function Frame({ children, home }: { children: ReactNode; home: boolean }) {
  const [help, setHelp] = useState(false)
  return (
    <div className={home ? 'home' : 'workspace'}>
      <header className="navbar">
        <a href="/" className="brand">
          <svg
            width="33"
            height="33"
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <rect x="3" y="6" width="26" height="23" rx="5" />
            <path d="M3 13h26M10 3v6M22 3v6M12 22q4 5 8 0" />
            <path d="M12 18v.6M20 18v.6" strokeWidth="2.8" />
          </svg>
          when2post
        </a>
        <nav>
          <button onClick={() => setHelp(true)}>
            <CircleHelp />
            How it works
          </button>
          {!home && (
            <a href="/">
              <Plus />
              New calendar
            </a>
          )}
        </nav>
      </header>
      {children}
      {help && <Help close={() => setHelp(false)} />}
    </div>
  )
}

export default function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    function change() {
      setHash(location.hash)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return <Frame home={!hash}>{hash ? <Calendar key={hash} token={hash.slice(1)} /> : <Landing />}</Frame>
}
