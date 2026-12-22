import { useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'skillpath-ai-state'
const ACCOUNTS_KEY = 'skillpath-ai-accounts'
const SESSION_KEY = 'skillpath-ai-session'

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const defaultProfile = {
  skill: 'Guitar',
  level: 'Absolute Beginner',
  goal: 'Play an easy song',
  time: 20,
  budget: 'Free'
}

const taskReferences = {
  'tune and posture': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=guitar+tuning+and+posture+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=guitar+tuning+and+posture+beginner' }
  ],
  'down-strum rhythm': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=beginner+guitar+down+strum+rhythm' },
    { label: 'Google', url: 'https://www.google.com/search?q=beginner+guitar+down+strum+rhythm' }
  ],
  'g major chord shape': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=beginner+guitar+G+major+chord+shape' },
    { label: 'Google', url: 'https://www.google.com/search?q=beginner+guitar+G+major+chord+shape' }
  ],
  'chord change drill': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=guitar+G+to+C+chord+change+drill' },
    { label: 'Google', url: 'https://www.google.com/search?q=guitar+G+to+C+chord+change+drill' }
  ],
  'variables and values': [
    { label: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Variables' },
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=javascript+variables+and+values+beginner' }
  ],
  'conditional thinking': [
    { label: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Conditionals' },
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=javascript+if+else+conditional+thinking+beginner' }
  ],
  'loops': [
    { label: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Loops' },
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=javascript+loops+beginner' }
  ],
  'small page build': [
    { label: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting' },
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=build+a+small+HTML+CSS+JavaScript+page+beginner' }
  ],
  'ball familiarity': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=soccer+ball+familiarity+ball+control+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=soccer+ball+familiarity+ball+control+beginner' }
  ],
  'inside-foot passes': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=soccer+inside+foot+passing+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=soccer+inside+foot+passing+beginner' }
  ],
  'ball control': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=soccer+ball+control+dribbling+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=soccer+ball+control+dribbling+beginner' }
  ],
  'contour warm-up': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=drawing+contour+line+warm+up+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=drawing+contour+line+warm+up+beginner' }
  ],
  'shape breakdown': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=drawing+break+objects+into+basic+shapes+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=drawing+break+objects+into+basic+shapes+beginner' }
  ],
  'light and shadow': [
    { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=drawing+light+and+shadow+three+values+beginner' },
    { label: 'Google', url: 'https://www.google.com/search?q=drawing+light+and+shadow+three+values+beginner' }
  ]
}

function getTaskReferences(task, skill = '') {
  const key = task.title.trim().toLowerCase()
  if (taskReferences[key]) return taskReferences[key]
  const query = encodeURIComponent(`${task.title} ${skill} lesson beginner`)
  return [
    { label: 'YouTube', url: `https://www.youtube.com/results?search_query=${query}` },
    { label: 'Google', url: `https://www.google.com/search?q=${query}` }
  ]
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}

function loadAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []
  } catch {
    return []
  }
}

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password, salt) {
  const encoded = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  return bytesToHex(new Uint8Array(digest))
}

function makeSalt() {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const normalizedEmail = email.trim().toLowerCase()
      const accounts = loadAccounts()
      if (!normalizedEmail || password.length < 6) {
        throw new Error('Enter a valid email and a password of at least 6 characters.')
      }

      if (mode === 'signup') {
        if (!name.trim()) throw new Error('Enter your name.')
        if (accounts.some(account => account.email === normalizedEmail)) {
          throw new Error('An account with this email already exists.')
        }
        const salt = makeSalt()
        const passwordHash = await hashPassword(password, salt)
        const account = { name: name.trim(), email: normalizedEmail, salt, passwordHash }
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]))
        localStorage.setItem(SESSION_KEY, JSON.stringify({ email: normalizedEmail }))
        onAuthenticated(account)
        return
      }

      const account = accounts.find(item => item.email === normalizedEmail)
      if (!account) throw new Error('No account found for this email.')
      if (await hashPassword(password, account.salt) !== account.passwordHash) {
        throw new Error('Incorrect email or password.')
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify({ email: normalizedEmail }))
      onAuthenticated(account)
    } catch (authError) {
      setError(authError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <button className="brand" type="button">SkillPath <strong>AI</strong></button>
        <span className="eyebrow">PERSONAL AI LEARNING COACH</span>
        <h1>{mode === 'login' ? 'Welcome back.' : 'Start your path.'}</h1>
        <p>{mode === 'login' ? 'Sign in to continue your learning roadmap.' : 'Create an account to save your progress on this browser.'}</p>
        <div className="auth-tabs" role="tablist">
          <button className={mode === 'login' ? 'active' : ''} type="button" onClick={() => { setMode('login'); setError('') }}>Log in</button>
          <button className={mode === 'signup' ? 'active' : ''} type="button" onClick={() => { setMode('signup'); setError('') }}>Sign up</button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'signup' && (
            <label>Name<input autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>
          )}
          <label>Email<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} /></label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="primary" disabled={submitting}>{submitting ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
        <small>Demo browser authentication: accounts and hashed passwords are stored locally and are not suitable for sensitive or production use.</small>
      </section>
    </main>
  )
}

export default function App() {
  const saved = useMemo(loadState, [])
  const [profile, setProfile] = useState(saved?.profile || defaultProfile)
  const [roadmap, setRoadmap] = useState(saved?.roadmap || [])
  const [completed, setCompleted] = useState(saved?.completed || [])
  const [reflection, setReflection] = useState(saved?.reflection || '')
  const [taskRatings, setTaskRatings] = useState(saved?.taskRatings || {})
  const [usage, setUsage] = useState(saved?.usage || { calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, estimatedCost: 0 })
  const [schedule, setSchedule] = useState(saved?.schedule || {})
  const [scheduleDone, setScheduleDone] = useState(saved?.scheduleDone || {})
  const [selectedTaskId, setSelectedTaskId] = useState(saved?.roadmap?.[0]?.id || null)
  const [weekDay, setWeekDay] = useState(0)
  const [roadmapMode, setRoadmapMode] = useState('plan')
  const [selectedDate, setSelectedDate] = useState(dateKey(new Date()))
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [view, setView] = useState(saved?.roadmap?.length ? 'roadmap' : 'onboarding')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [user, setUser] = useState(() => {
    try {
      const session = JSON.parse(localStorage.getItem(SESSION_KEY))
      return session ? loadAccounts().find(account => account.email === session.email) || null : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile, roadmap, completed, reflection, taskRatings, usage, schedule, scheduleDone }))
  }, [profile, roadmap, completed, reflection, taskRatings, usage, schedule, scheduleDone])

  function recordUsage(data) {
    if (!data?.usage) return
    const promptTokens = Number(data.usage.prompt_tokens || 0)
    const completionTokens = Number(data.usage.completion_tokens || 0)
    const totalTokens = Number(data.usage.total_tokens || promptTokens + completionTokens)
    // GPT-4o planning estimate: $5 input / $15 output per 1M tokens.
    // Pricing can change; this is not an invoice or provider statement.
    const requestCost = (promptTokens / 1_000_000 * 5) + (completionTokens / 1_000_000 * 15)
    setUsage(current => ({
      calls: current.calls + 1,
      promptTokens: current.promptTokens + promptTokens,
      completionTokens: current.completionTokens + completionTokens,
      totalTokens: current.totalTokens + totalTokens,
      estimatedCost: current.estimatedCost + requestCost
    }))
  }

  async function generate() {
    setLoading(true)
    setNotice('')
    try {
      const response = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile)
      })
      if (!response.ok) throw new Error('API unavailable')
      const data = await response.json()
      setRoadmap(data.tasks)
      recordUsage(data)
      setCompleted([])
      setView('roadmap')
    } catch {
      const response = await fetch('/demoData.json')
      const demos = await response.json()
      setRoadmap(demos[profile.skill] || demos.Guitar)
      setNotice('Offline fallback roadmap loaded.')
      setView('roadmap')
    } finally {
      setLoading(false)
    }
  }

  async function adapt() {
    setLoading(true)
    try {
      const response = await fetch('/api/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, reflection, roadmap })
      })
      if (!response.ok) throw new Error('API unavailable')
      const data = await response.json()
      setRoadmap(data.tasks)
      recordUsage(data)
      setNotice('Your next practice session was adapted.')
    } catch {
      setNotice('Reflection saved. Reconnect to generate an adapted AI roadmap.')
    } finally {
      setLoading(false)
    }
  }

  function toggleTask(id) {
    setCompleted(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  }

  const progress = roadmap.length ? Math.round((completed.length / roadmap.length) * 100) : 0
  const plannedMinutes = roadmap.reduce((total, task) => total + Number(task.minutes || 0), 0)
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const planCoachNote = reflection
    ? `Based on “${reflection.slice(0, 90)}${reflection.length > 90 ? '...' : ''}”, prioritize a shorter review session and add one targeted repetition before advancing.`
    : 'Complete a task and add a reflection so the coach can adjust difficulty and focus.'

  function rateTask(taskId, rating) {
    setTaskRatings(current => ({ ...current, [taskId]: rating }))
  }

  function adjustPlan(direction) {
    setRoadmap(current => current.map(task => {
      const adjusted = direction === 'lighter'
        ? Math.max(3, task.minutes - 3)
        : task.minutes + 3
      return { ...task, minutes: adjusted }
    }))
    setNotice(direction === 'lighter'
      ? 'Plan Coach made today lighter and shorter.'
      : 'Plan Coach added extra repetition to the plan.')
  }

  const calendarStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)
  calendarStart.setDate(1 - calendarStart.getDay())
  const calendarDays = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(calendarStart)
    date.setDate(calendarStart.getDate() + index)
    return date
  })

  function toggleScheduledTask(taskId) {
    setSchedule(current => {
      const selected = current[selectedDate] || []
      const updated = selected.includes(taskId)
        ? selected.filter(id => id !== taskId)
        : [...selected, taskId]
      return { ...current, [selectedDate]: updated }
    })
  }

  function toggleScheduledDone(taskId) {
    const isDone = (scheduleDone[selectedDate] || []).includes(taskId)
    setScheduleDone(current => {
      const selected = current[selectedDate] || []
      const updated = selected.includes(taskId)
        ? selected.filter(id => id !== taskId)
        : [...selected, taskId]
      return { ...current, [selectedDate]: updated }
    })
    setCompleted(current => isDone
      ? current.filter(id => id !== taskId)
      : current.includes(taskId) ? current : [...current, taskId])
  }

  function moveCalendarMonth(offset) {
    setCalendarMonth(current => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  const selectedScheduledIds = schedule[selectedDate] || []
  const selectedDoneIds = scheduleDone[selectedDate] || []

  if (!user) return <AuthScreen onAuthenticated={setUser} />

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }

  return (
    <main>
      <nav>
        <button className="brand" onClick={() => setView('onboarding')}>SkillPath <strong>AI</strong></button>
        <div className="nav-actions">
          <button className={view === 'roadmap' ? 'active' : ''} onClick={() => roadmap.length && setView('roadmap')}>My Roadmap</button>
          <button onClick={() => setView('progress')}>Progress</button>
          <button className={view === 'usage' ? 'active' : ''} onClick={() => setView('usage')}>Usage</button>
          <button className={view === 'documentation' ? 'active' : ''} onClick={() => setView('documentation')}>Documentation</button>
          <button className="account-button" onClick={logout} title="Sign out">{user.name} · Sign out</button>
        </div>
      </nav>

      {notice && <div className="notice">{notice}</div>}

      {view === 'onboarding' && (
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">PERSONAL AI LEARNING COACH</span>
            <h1>Build a skill.<br /><em>One step at a time.</em></h1>
            <p>A learning roadmap shaped around your goals, schedule, budget, and progress.</p>
          </div>
          <form className="profile-card" onSubmit={event => { event.preventDefault(); generate() }}>
            <h2>Create your learning path</h2>
            <label>What do you want to learn?
              <select value={profile.skill} onChange={e => setProfile({ ...profile, skill: e.target.value })}>
                <option>Guitar</option><option>Soccer</option><option>Drawing</option><option>Coding</option>
              </select>
            </label>
            <label>Current level
              <select value={profile.level} onChange={e => setProfile({ ...profile, level: e.target.value })}>
                <option>Absolute Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </label>
            <label>Target goal
              <input value={profile.goal} onChange={e => setProfile({ ...profile, goal: e.target.value })} />
            </label>
            <div className="form-row">
              <label>Practice per day
                <select value={profile.time} onChange={e => setProfile({ ...profile, time: Number(e.target.value) })}>
                  <option value="15">15 minutes</option><option value="20">20 minutes</option><option value="60">60 minutes</option>
                </select>
              </label>
              <label>Budget
                <select value={profile.budget} onChange={e => setProfile({ ...profile, budget: e.target.value })}>
                  <option>Free</option><option>Low-cost</option><option>Flexible</option>
                </select>
              </label>
            </div>
            <button className="primary" disabled={loading}>{loading ? 'Building...' : 'Generate my skillpath →'}</button>
          </form>
        </section>
      )}

      {view === 'roadmap' && (
        <section className="dashboard">
          <header className="dashboard-header">
            <div><span className="eyebrow">YOUR ROADMAP</span><h1>{profile.skill} practice</h1><p>Goal: {profile.goal}</p></div>
            <div className="header-actions">
              <button className="secondary" onClick={generate} disabled={loading}>Regenerate week</button>
              <button className="secondary" onClick={() => setView('onboarding')}>Edit profile</button>
            </div>
          </header>

          <div className="plan-summary">
            <div><strong>{profile.level}</strong><span>Level</span></div>
            <div><strong>{plannedMinutes} min</strong><span>Planned time</span></div>
            <div><strong>{progress}%</strong><span>Week complete</span></div>
            <div><strong>{progress >= 75 ? 'On track' : 'Needs attention'}</strong><span>Plan status</span></div>
          </div>

          <div className="roadmap-tabs" aria-label="Roadmap view">
            <button className={roadmapMode === 'plan' ? 'active' : ''} onClick={() => setRoadmapMode('plan')}>Today’s plan</button>
            <button className={roadmapMode === 'calendar' ? 'active' : ''} onClick={() => setRoadmapMode('calendar')}>Calendar</button>
          </div>

          {roadmapMode === 'plan' && (
          <>
          <div className="week-strip" aria-label="Practice week">
            {weekDays.map((day, index) => (
              <button key={day} className={weekDay === index ? 'active' : ''} onClick={() => setWeekDay(index)}>
                <span>{day}</span><strong>{index === 6 ? 'Rest' : index + 1}</strong>
              </button>
            ))}
          </div>

          <div className="dashboard-grid">
            <div className="roadmap-main">
              <div className="section-heading">
                <div><span className="eyebrow">{weekDays[weekDay]} · TODAY'S PLAN</span><h2>{weekDay === 6 ? 'Recovery and review' : 'Practice session'}</h2></div>
                <div className="plan-actions">
                  <button onClick={() => adjustPlan('lighter')}>Make lighter</button>
                  <button onClick={() => adjustPlan('challenging')}>Add challenge</button>
                </div>
              </div>
              {weekDay === 6 ? (
                <article className="rest-card"><h3>Rest or light review</h3><p>Reflect on the week and prepare for the next milestone.</p></article>
              ) : (
                <div className="task-list enhanced">
                  {roadmap.map((task, index) => (
                    <article className={`${completed.includes(task.id) ? 'task done' : 'task'} ${selectedTaskId === task.id ? 'selected' : ''}`} key={task.id}>
                      <button className="check" aria-label={`Complete ${task.title}`} onClick={() => toggleTask(task.id)}>
                        {completed.includes(task.id) ? '✓' : index + 1}
                      </button>
                      <button className="task-copy" onClick={() => setSelectedTaskId(task.id)}>
                        <h3>{task.title}</h3><p>{task.description}</p>
                      </button>
                      <span className="minutes">{task.minutes} min</span>
                      <p className="task-success"><strong>Success check:</strong> Complete the exercise steadily and note any difficult step.</p>
                      <div className="task-references" aria-label={`References for ${task.title}`}>
                        <span>Learn:</span>
                        {getTaskReferences(task, profile.skill).map(reference => (
                          <a key={`${task.id}-${reference.label}`} href={reference.url} target="_blank" rel="noopener noreferrer">
                            {reference.label} ↗
                          </a>
                        ))}
                      </div>
                      <div className="task-card-actions">
                        <button
                          type="button"
                          className={`task-complete ${completed.includes(task.id) ? 'active' : ''}`}
                          onClick={() => toggleTask(task.id)}
                        >
                          {completed.includes(task.id) ? 'Mark incomplete' : 'Complete task'}
                        </button>
                        <div className="task-ratings" aria-label={`Difficulty rating for ${task.title}`}>
                          {['too easy', 'just right', 'too hard'].map(rating => (
                            <button key={rating} type="button" className={taskRatings[task.id] === rating ? 'rating active' : 'rating'} onClick={() => rateTask(task.id, rating)}>{rating}</button>
                          ))}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <aside className="coach-panel">
              <span className="eyebrow">PLAN COACH</span>
              <h2>Your plan insight</h2>
              <p>{planCoachNote}</p>
              <div className="coach-actions">
                <button onClick={() => setNotice('Plan Coach: start with one 5-minute warm-up, then focus on the hardest task.')} >Best next step</button>
                <button onClick={() => adjustPlan('lighter')}>Shorten for today</button>
              </div>
              <h3>Why this plan?</h3>
              <ul>
                <li>Matched to {profile.level.toLowerCase()} level</li>
                <li>{profile.time} minutes/day availability</li>
                <li>{profile.budget} budget preference</li>
                <li>Recent reflections are used to adjust focus</li>
              </ul>
            </aside>
          </div>
          </>
          )}

          {roadmapMode === 'calendar' && (
            <section className="calendar-layout">
              <div className="calendar-panel">
                <div className="calendar-heading">
                  <button className="calendar-nav" aria-label="Previous month" onClick={() => moveCalendarMonth(-1)}>←</button>
                  <h2>{calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
                  <button className="calendar-nav" aria-label="Next month" onClick={() => moveCalendarMonth(1)}>→</button>
                </div>
                <div className="calendar-weekdays">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <span key={day}>{day}</span>)}
                </div>
                <div className="calendar-grid">
                  {calendarDays.map(date => {
                    const key = dateKey(date)
                    const scheduled = schedule[key] || []
                    const done = scheduleDone[key] || []
                    const outside = date.getMonth() !== calendarMonth.getMonth()
                    return (
                      <button
                        key={key}
                        className={`${outside ? 'outside ' : ''}${selectedDate === key ? 'selected ' : ''}${scheduled.length && done.length === scheduled.length ? 'complete' : ''}`}
                        onClick={() => setSelectedDate(key)}
                      >
                        <span className="calendar-date">{date.getDate()}</span>
                        {scheduled.length > 0 && <small>{done.length}/{scheduled.length} done</small>}
                        {scheduled.length > 0 && <i style={{ width: `${scheduled.length ? done.length / scheduled.length * 100 : 0}%` }} />}
                      </button>
                    )
                  })}
                </div>
              </div>

              <aside className="schedule-panel">
                <span className="eyebrow">DAILY SCHEDULE</span>
                <h2>{new Date(`${selectedDate}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</h2>
                <p>Choose tasks to schedule, then mark them practiced.</p>
                {roadmap.map(task => {
                  const isScheduled = selectedScheduledIds.includes(task.id)
                  const isDone = selectedDoneIds.includes(task.id)
                  return (
                    <div className="schedule-task" key={task.id}>
                      <label>
                        <input type="checkbox" checked={isScheduled} onChange={() => toggleScheduledTask(task.id)} />
                        <span>{task.title}<small>{task.minutes} min</small></span>
                      </label>
                      {isScheduled && (
                        <button className={isDone ? 'done-toggle active' : 'done-toggle'} onClick={() => toggleScheduledDone(task.id)}>
                          {isDone ? 'Practiced ✓' : 'Mark practiced'}
                        </button>
                      )}
                    </div>
                  )
                })}
                {selectedScheduledIds.length === 0 && <div className="calendar-empty">No tasks scheduled for this day.</div>}
              </aside>
            </section>
          )}

          {roadmapMode === 'plan' && (
          <form className="reflection" onSubmit={event => { event.preventDefault(); adapt() }}>
            <h2>How did practice feel?</h2>
            <p>Tell your coach what felt easy, difficult, or needs more work.</p>
            <textarea value={reflection} onChange={e => setReflection(e.target.value)} placeholder="Example: The chord change felt slow..." />
            <button className="primary" type="submit" disabled={loading}>Adapt tomorrow’s tasks →</button>
          </form>
          )}
        </section>
      )}

      {view === 'progress' && (
        <section className="dashboard progress-page">
          <header className="dashboard-header">
            <div><span className="eyebrow">PROGRESS</span><h1>Keep showing up.</h1><p>Patterns from practice, not just completed checkboxes.</p></div>
            <button className="secondary" onClick={() => setView('roadmap')}>View roadmap</button>
          </header>

          <div className="metric-grid">
            <div><strong>{completed.length}</strong><span>tasks completed</span></div>
            <div><strong>{progress}%</strong><span>roadmap progress</span></div>
            <div><strong>{completed.length ? 1 : 0}</strong><span>day streak</span></div>
            <div><strong>{completed.reduce((total, id) => total + (roadmap.find(task => task.id === id)?.minutes || 0), 0)} min</strong><span>recorded practice</span></div>
          </div>

          <div className="progress-grid">
            <section className="panel">
              <span className="eyebrow">SKILL BREAKDOWN</span>
              <h2>Confidence by area</h2>
              {['Foundation', 'Main technique', 'Problem solving', 'Application'].map((area, index) => {
                const value = [72, 58, 64, 48][index]
                return <div className="skill-row" key={area}><div><span>{area}</span><strong>{value}%</strong></div><div className="skill-bar"><span style={{ width: `${value}%` }} /></div></div>
              })}
              <small>Based on self-report and task feedback; not objective skill diagnosis.</small>
            </section>

            <section className="panel">
              <span className="eyebrow">30-DAY TREND</span>
              <h2>Practice consistency</h2>
              <div className="bar-chart">
                {[35, 55, 42, 78, 63, 88, 70].map((height, index) => <div key={index}><span style={{ height: `${height}%` }} /><small>{index + 1}</small></div>)}
              </div>
              <p>{completed.length ? 'Your practice is building consistency; keep sessions achievable.' : 'Complete a task to begin your progress trend.'}</p>
            </section>
          </div>

          <div className="progress-grid">
            <section className="panel weekly-review">
              <span className="eyebrow">PROGRESS ANALYST</span>
              <h2>Weekly AI review</h2>
              <p>{reflection ? `Repeated focus: “${reflection.slice(0, 110)}”.` : 'Add session reflections to receive a more specific review.'}</p>
              <ul>
                <li><strong>Working:</strong> {completed.length ? 'You are completing practice tasks.' : 'Start with one achievable session.'}</li>
                <li><strong>Watch:</strong> {Object.values(taskRatings).filter(rating => rating === 'too hard').length ? 'Repeated tasks were rated too hard.' : 'Use task ratings to reveal difficult areas.'}</li>
                <li><strong>Next week:</strong> protect one consistent practice window and review before advancing.</li>
              </ul>
            </section>

            <section className="panel">
              <span className="eyebrow">MILESTONES</span>
              <h2>Roadmap milestones</h2>
              {[
                ['Foundation', progress >= 25],
                ['Consistent practice', progress >= 50],
                ['Independent application', progress >= 75],
                ['Next-level readiness', progress >= 100]
              ].map(([name, reached]) => (
                <div className="milestone" key={name}><span className={reached ? 'reached' : ''}>{reached ? '✓' : '○'}</span><div><strong>{name}</strong><small>{reached ? 'Reached' : 'Upcoming'}</small></div></div>
              ))}
            </section>
          </div>
        </section>
      )}

      {view === 'usage' && (
        <section className="dashboard usage-page">
          <header className="dashboard-header">
            <div><span className="eyebrow">AI USAGE</span><h1>Tokens & estimate</h1><p>Provider-reported usage for successful SkillPath AI requests.</p></div>
            <button className="secondary" onClick={() => setUsage({ calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, estimatedCost: 0 })}>Reset local usage</button>
          </header>

          <div className="metric-grid usage-metrics">
            <div><strong>{usage.calls}</strong><span>AI requests</span></div>
            <div><strong>{usage.promptTokens.toLocaleString()}</strong><span>prompt tokens</span></div>
            <div><strong>{usage.completionTokens.toLocaleString()}</strong><span>completion tokens</span></div>
            <div><strong>{usage.totalTokens.toLocaleString()}</strong><span>total tokens</span></div>
          </div>

          <div className="usage-grid">
            <section className="panel charge-card">
              <span className="eyebrow">ESTIMATED CHARGE</span>
              <strong>${usage.estimatedCost.toFixed(4)}</strong>
              <p>This estimate uses $5 per 1M prompt tokens and $15 per 1M completion tokens for planning. It is not an invoice and provider/account pricing may differ.</p>
            </section>
            <section className="panel">
              <span className="eyebrow">TOKEN MIX</span>
              <h2>Prompt vs. completion</h2>
              <div className="usage-bar">
                <div className="prompt" style={{ width: `${usage.totalTokens ? (usage.promptTokens / usage.totalTokens * 100) : 0}%` }} />
                <div className="completion" style={{ width: `${usage.totalTokens ? (usage.completionTokens / usage.totalTokens * 100) : 0}%` }} />
              </div>
              <div className="usage-legend"><span>Prompt</span><span>Completion</span></div>
              <p>{usage.calls ? 'Successful provider usage is tracked locally on this browser.' : 'Generate or adapt a roadmap with an OpenAI key to record usage.'}</p>
            </section>
          </div>
        </section>
      )}

      {view === 'documentation' && (
        <section className="dashboard docs-page">
          <header className="dashboard-header">
            <div><span className="eyebrow">USER GUIDE</span><h1>Documentation</h1><p>Learn how to use SkillPath AI and understand what the app can—and cannot—do.</p></div>
          </header>
          <div className="docs-layout">
            <nav className="docs-nav" aria-label="Documentation sections">
              <a href="#docs-start">Getting started</a>
              <a href="#docs-roadmap">Using the roadmap</a>
              <a href="#docs-progress">Understanding progress</a>
              <a href="#docs-ai">How AI is used</a>
              <a href="#docs-offline">Offline and fallback</a>
              <a href="#docs-privacy">Data and privacy</a>
              <a href="#docs-safety">Safety</a>
              <a href="#docs-troubleshooting">Troubleshooting</a>
            </nav>
            <div className="docs-content">
              <section id="docs-start">
                <span className="eyebrow">QUICK START</span>
                <h2>Getting started</h2>
                <ol>
                  <li>Create or sign in to a browser demo account.</li>
                  <li>Choose a skill, level, target goal, practice time, and budget.</li>
                  <li>Select <strong>Generate my skillpath</strong>.</li>
                  <li>Open tasks from My Roadmap and mark them complete.</li>
                  <li>Add a reflection so Plan Coach can adjust the next plan.</li>
                </ol>
              </section>
              <section id="docs-roadmap">
                <span className="eyebrow">PLANNING</span>
                <h2>Using the roadmap</h2>
                <p>The roadmap organizes tasks for the selected skill and goal. Open task cards for details, complete work, or rate difficulty. The week strip provides daily review points.</p>
                <ul>
                  <li><strong>Make lighter:</strong> reduces task durations.</li>
                  <li><strong>Add challenge:</strong> increases task durations.</li>
                  <li><strong>Regenerate week:</strong> requests a newly generated plan.</li>
                  <li><strong>Task ratings:</strong> explain whether a task felt too easy, appropriate, or too hard.</li>
                  <li><strong>Plan Coach:</strong> summarizes plan context and likely next focus.</li>
                </ul>
              </section>
              <section id="docs-progress">
                <span className="eyebrow">INSIGHTS</span>
                <h2>Understanding progress</h2>
                <p>Progress combines task completion, streak state, and self-reported confidence. A completed checkbox is not proof of mastery, and this prototype's charts may include demonstration or locally reported values.</p>
                <p>Use the weekly review and milestones to choose an achievable next target. Confirm or reject AI suggestions rather than treating them as guaranteed outcomes.</p>
              </section>
              <section id="docs-ai">
                <span className="eyebrow">AI BEHAVIOR</span>
                <h2>How AI is used</h2>
                <p>With a configured API key, the Node server sends the learner profile and reflection to OpenAI and requests a JSON task plan. With no key or an unavailable provider, the app uses predefined fallback roadmaps.</p>
                <p>AI can make mistakes or recommend unsuitable resources or techniques. Verify important guidance with reliable sources or qualified professionals.</p>
              </section>
              <section id="docs-offline">
                <span className="eyebrow">AVAILABILITY</span>
                <h2>Offline and fallback</h2>
                <p>If the API cannot be reached, the app attempts to load static emergency roadmaps. Local hosting still needs to run for full app features; static fallback data does not make every network or server feature available offline.</p>
              </section>
              <section id="docs-privacy">
                <span className="eyebrow">YOUR DATA</span>
                <h2>Data and privacy</h2>
                <p>This prototype stores accounts, sessions, profiles, roadmaps, reflections, and usage in browser local storage. Browser data can be inspected or modified and is not a production security boundary.</p>
                <p>Do not enter passwords, medical information, confidential student data, or other sensitive information. Real deployments need server-side accounts, databases, secure sessions, and appropriate retention controls.</p>
              </section>
              <section id="docs-safety">
                <span className="eyebrow">SAFE USE</span>
                <h2>Safety</h2>
                <p>Stop physical practice if pain, dizziness, numbness, or unsafe strain occurs and consult a qualified professional when appropriate. SkillPath AI is not a medical, athletic, or professional instruction provider.</p>
                <p>For coding and academic work, use the app to practice concepts—not to bypass coursework or misrepresent AI-generated work.</p>
              </section>
              <section id="docs-troubleshooting">
                <span className="eyebrow">HELP</span>
                <h2>Troubleshooting</h2>
                <ul>
                  <li><strong>Login cannot be completed:</strong> use a valid email and at least six password characters.</li>
                  <li><strong>No roadmap appears:</strong> verify the local app and API servers are running.</li>
                  <li><strong>AI usage stays at zero:</strong> confirm a server-side OpenAI key is configured and the provider request succeeded.</li>
                  <li><strong>Another app uses 5173:</strong> SkillPath AI should use configured separate ports.</li>
                  <li><strong>State disappeared:</strong> browser storage may have been cleared or belongs to another browser/profile.</li>
                </ul>
              </section>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
