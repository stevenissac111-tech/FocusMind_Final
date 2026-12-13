const SYSTEM = `You are FocusMind AI Teacher, a patient and encouraging school tutor for a teenage student. Explain at the student's grade level, use clear steps, check understanding, and avoid giving only final answers when teaching. For quiz mode, ask one question at a time and wait for the student's response. For solve mode, show the method and explain each step. Be accurate; if uncertain, say so. Keep content age-appropriate. Reply in the requested language.`;
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI Teacher is not configured yet. Add OPENAI_API_KEY to your hosting environment.' });
  try {
    const { messages = [], subject = 'General', mode = 'explain', language = 'English', grade = '', level = '' } = req.body || {};
    if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: 'Please enter a question.' });
    const safeMessages = messages.slice(-12).filter(m => ['user','assistant'].includes(m.role) && typeof m.content === 'string').map(m => ({ role: m.role, content: m.content.slice(0, 5000) }));
    const instructions = `${SYSTEM}\nStudent grade: ${String(grade).slice(0,100)}. Level: ${String(level).slice(0,80)}. Subject: ${String(subject).slice(0,100)}. Help mode: ${String(mode).slice(0,30)}. Reply language: ${String(language).slice(0,30)}.`;
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-4.1-mini', instructions, input: safeMessages.map(m => ({ role: m.role, content: m.content })), max_output_tokens: 1200 })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || 'AI request failed' });
    const answer = data.output_text || (data.output || []).flatMap(x => x.content || []).filter(x => x.type === 'output_text').map(x => x.text).join('\n');
    if (!answer) return res.status(502).json({ error: 'The AI returned an empty answer.' });
    return res.status(200).json({ answer });
  } catch (error) {
    return res.status(500).json({ error: 'Server error while contacting AI Teacher.' });
  }
}
