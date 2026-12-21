import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const port = Number(process.env.PORT || 3002)

const fallbackTasks = {
  Guitar: [
    { id: 'g1', title: 'Tune and posture', description: 'Tune every string and practice a comfortable seated posture.', minutes: 5 },
    { id: 'g2', title: 'Down-strum rhythm', description: 'Practice steady down-strums over four-beat counts.', minutes: 5 },
    { id: 'g3', title: 'G major chord shape', description: 'Place the G chord slowly and check for clear tones.', minutes: 5 },
    { id: 'g4', title: 'Chord change drill', description: 'Move slowly between G and C major, then add strumming.', minutes: 5 }
  ],
  Coding: [
    { id: 'c1', title: 'Variables and values', description: 'Create variables and predict how each value is used.', minutes: 5 },
    { id: 'c2', title: 'Conditional thinking', description: 'Write a simple if/else decision.', minutes: 5 },
    { id: 'c3', title: 'Loops', description: 'Print a sequence using a loop.', minutes: 5 },
    { id: 'c4', title: 'Small page build', description: 'Combine variables and conditions in a tiny page.', minutes: 5 }
  ]
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = ''
    request.on('data', chunk => { body += chunk; if (body.length > 1e6) request.destroy() })
    request.on('end', () => {
      try { resolve(JSON.parse(body || '{}')) } catch (error) { reject(error) }
    })
  })
}

function send(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' })
  response.end(JSON.stringify(value))
}

async function aiTasks(profile, reflection) {
  if (!process.env.OPENAI_API_KEY) return null
  const prompt = reflection
    ? `Adapt an existing ${profile.skill} roadmap for a ${profile.level} learner. Goal: ${profile.goal}. Daily time: ${profile.time} minutes. Budget: ${profile.budget}. Reflection: ${reflection}. Return JSON {"tasks":[{"id":"a1","title":"...","description":"...","minutes":number},...]}.`
    : `Create a ${profile.skill} roadmap for a ${profile.level} learner. Goal: ${profile.goal}. Daily time: ${profile.time} minutes. Budget: ${profile.budget}. Return JSON {"tasks":[{"id":"d1","title":"...","description":"...","minutes":number},...]}.`
  const result = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: 'Create practical, concise learning tasks and return valid JSON only.' }, { role: 'user', content: prompt }]
    })
  })
  if (!result.ok) throw new Error(`AI request failed: ${result.status}`)
  const data = await result.json()
  return {
    tasks: JSON.parse(data.choices[0].message.content).tasks,
    usage: data.usage || null,
    model: 'gpt-4o'
  }
}

function fallback(profile) {
  return {
    tasks: (fallbackTasks[profile.skill] || fallbackTasks.Coding).map(task => ({
      ...task,
      minutes: Math.max(3, Math.min(task.minutes, Number(profile.time) || 20))
    }))
  }
}

const mimeTypes = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST,OPTIONS' })
    return response.end()
  }
  if (request.method === 'POST' && (request.url === '/api/roadmap' || request.url === '/api/adapt')) {
    try {
      const body = await readJson(request)
      const profile = body.profile || body
      const reflection = body.reflection || ''
      const generated = await aiTasks(profile, reflection)
      send(response, 200, generated || { ...fallback(profile), usage: null, model: null })
    } catch (error) {
      send(response, 500, { error: error.message })
    }
    return
  }

  const requested = request.url === '/' ? '/index.html' : request.url.split('?')[0]
  const publicDir = fs.existsSync(path.join(root, 'dist')) ? path.join(root, 'dist') : path.join(root, 'public')
  let filePath = path.join(publicDir, decodeURIComponent(requested))
  if (!filePath.startsWith(publicDir)) return send(response, 403, { error: 'Forbidden' })
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) filePath = path.join(publicDir, 'index.html')
  if (fs.existsSync(filePath)) {
    response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream' })
    fs.createReadStream(filePath).pipe(response)
  } else {
    send(response, 404, { error: 'Not found' })
  }
})

server.listen(port, () => console.log(`SkillPath AI server running at http://localhost:${port}`))
