import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Landing } from './pages/Landing'
import { Board } from './pages/Board'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        {/* Links minted before calendars had names. */}
        <Route path="/c/:boardKey" element={<Board />} />
        <Route path="/:boardKey" element={<Board />} />
      </Routes>
    </BrowserRouter>
  )
}
