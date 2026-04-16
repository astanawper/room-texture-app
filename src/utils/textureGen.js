/**
 * Generates a seamless wall texture via OpenAI gpt-image-1.
 * Returns a data URL string (data:image/png;base64,...)
 */
export async function generateTexture(apiKey, userPrompt) {
  if (!apiKey?.trim()) throw new Error('No API key provided.')
  if (!userPrompt?.trim()) throw new Error('Prompt cannot be empty.')

  const prompt = `Seamless tileable architectural wall surface texture: ${userPrompt}. 
Photorealistic PBR material, flat frontal view with no perspective, 
uniform neutral lighting, tileable without visible seams or edges, 
suitable for 3D architectural rendering.`

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-image-1',
      prompt,
      n: 1,
      size: '1024x1024',
    }),
  })

  if (!response.ok) {
    let message = `OpenAI API error ${response.status}`
    try {
      const body = await response.json()
      message = body.error?.message || message
    } catch { /* ignore parse errors */ }
    throw new Error(message)
  }

  const data = await response.json()

  // gpt-image-1 returns b64_json
  const b64 = data.data?.[0]?.b64_json
  if (b64) return `data:image/png;base64,${b64}`

  // DALL-E 3 / older models may return url
  const url = data.data?.[0]?.url
  if (url) return url

  throw new Error('Unexpected API response: no image data found.')
}
