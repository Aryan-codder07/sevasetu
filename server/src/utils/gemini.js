// ============================================================
// Gemini Vision AI Price Estimator (utils/gemini.js)
// Uploaded photo ko base64 me convert karke Google Gemini API
// (gemini-3-flash-preview) ko bhejta hai aur structured JSON estimate
// (problem, min/max INR price, time, urgency, parts) return karta hai.
// Agar key missing ho to safe smart-fallback estimate deta hai.
// ============================================================

const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

const CATEGORY_FALLBACKS = {
  Plumbing: {
    problem: 'Tap / Pipe Leakage or Fitting Wear',
    estimatedPriceMin: 350,
    estimatedPriceMax: 650,
    time: '45–60 min',
    urgency: 'Medium',
    partsNeeded: ['PTFE Teflon tape', 'Washer / Spindle cartridge', 'Silicone sealant'],
    suggestedService: 'Tap, Pipe Leakage & Drain Repair',
  },
  Electrical: {
    problem: 'Switchboard, Wiring or MCB Fault',
    estimatedPriceMin: 300,
    estimatedPriceMax: 750,
    time: '45–75 min',
    urgency: 'High',
    partsNeeded: ['Copper lugs / wire', 'Modular switch / socket', 'Insulation tape'],
    suggestedService: 'Switchboard, Fan & MCB Repair',
  },
  'AC & Appliance': {
    problem: 'AC Cooling Drop / Coil Dust Buildup',
    estimatedPriceMin: 550,
    estimatedPriceMax: 1200,
    time: '60–90 min',
    urgency: 'Medium',
    partsNeeded: ['Foam coil cleaner', 'Drain pipe flush', 'Capacitor check'],
    suggestedService: 'Split / Window AC Jet Foam Service',
  },
  Cleaning: {
    problem: 'Deep Grease, Stain or Surface Sanitization',
    estimatedPriceMin: 899,
    estimatedPriceMax: 1799,
    time: '120–180 min',
    urgency: 'Low',
    partsNeeded: ['Eco degreaser solution', 'Microfiber pads', 'Steam sanitizer'],
    suggestedService: 'Full Kitchen & Bathroom Deep Cleaning',
  },
  Carpentry: {
    problem: 'Door Hinge, Lock or Modular Alignment',
    estimatedPriceMin: 400,
    estimatedPriceMax: 950,
    time: '60–90 min',
    urgency: 'Medium',
    partsNeeded: ['Hydraulic hinges', 'Wood screws', 'Latch / cylinder lock'],
    suggestedService: 'Door Lock, Hinge & Furniture Assembly',
  },
  Painting: {
    problem: 'Wall Seepage Patch / Paint Touch-Up',
    estimatedPriceMin: 1200,
    estimatedPriceMax: 2800,
    time: '180–300 min',
    urgency: 'Low',
    partsNeeded: ['Wall putty', 'Primer coat', 'Washable emulsion paint'],
    suggestedService: 'Living Room Accent Wall Painting',
  },
};

const getSmartFallbackEstimate = (category = 'Plumbing', notes = '') => {
  const base = CATEGORY_FALLBACKS[category] || {
    problem: `${category} Inspection & Service Needed`,
    estimatedPriceMin: 399,
    estimatedPriceMax: 899,
    time: '45–90 min',
    urgency: 'Medium',
    partsNeeded: ['Standard inspection kit', 'Minor consumables'],
    suggestedService: category,
  };

  const lower = String(notes || '').toLowerCase();
  let urgency = base.urgency;
  let min = base.estimatedPriceMin;
  let max = base.estimatedPriceMax;
  if (/burst|spark|fire|shock|flood|urgent|emergency|smoke/.test(lower)) {
    urgency = 'High';
    min = Math.round(min * 1.25);
    max = Math.round(max * 1.3);
  }

  return {
    problem: notes?.trim() ? `${base.problem} (${notes.trim().slice(0, 60)})` : base.problem,
    estimatedPriceMin: min,
    estimatedPriceMax: max,
    time: base.time,
    urgency,
    partsNeeded: base.partsNeeded,
    suggestedService: base.suggestedService,
    provider: 'smart-fallback',
  };
};

const estimateWithGeminiVision = async ({ buffer, mimeType, category, notes = '' }) => {
  if (!isGeminiConfigured()) {
    return getSmartFallbackEstimate(category, notes);
  }

  const apiKey = String(process.env.GEMINI_API_KEY).trim();
  const base64Image = buffer.toString('base64');
  const models = [
    process.env.GEMINI_MODEL || 'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
  ];

  const prompt = `You are SevaSetu's home repair cost estimator for India.
Analyze this uploaded photo for category "${category}". ${notes ? `User notes: "${notes}".` : ''}
Respond ONLY with valid JSON (no markdown fences) matching this exact structure:
{
  "problem": "short clear issue title",
  "estimatedPriceMin": 350,
  "estimatedPriceMax": 650,
  "time": "45 min",
  "urgency": "Low" | "Medium" | "High" | "Critical",
  "partsNeeded": ["part 1", "part 2"],
  "suggestedService": "short Indian home service name"
}
Use realistic Indian home repair pricing in INR.`;

  try {
    let payload = null;
    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: mimeType || 'image/jpeg',
                    data: base64Image,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (res.ok) {
        payload = await res.json();
        break;
      }
      console.warn(`Gemini Vision model "${model}" returned ${res.status}`);
    }

    if (!payload) {
      return getSmartFallbackEstimate(category, notes);
    }
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    const min = Math.max(100, Number(parsed.estimatedPriceMin) || 350);
    const max = Math.max(min, Number(parsed.estimatedPriceMax) || min + 250);
    const allowedUrgency = ['Low', 'Medium', 'High', 'Critical'];

    return {
      problem: String(parsed.problem || `${category} Issue`),
      estimatedPriceMin: min,
      estimatedPriceMax: max,
      time: String(parsed.time || '45–60 min'),
      urgency: allowedUrgency.includes(parsed.urgency) ? parsed.urgency : 'Medium',
      partsNeeded: Array.isArray(parsed.partsNeeded)
        ? parsed.partsNeeded.map((p) => String(p)).slice(0, 6)
        : [],
      suggestedService: String(parsed.suggestedService || category),
      provider: 'gemini',
    };
  } catch (err) {
    console.warn('Gemini Vision estimate fallback:', err.message);
    return getSmartFallbackEstimate(category, notes);
  }
};

module.exports = {
  isGeminiConfigured,
  estimateWithGeminiVision,
};
