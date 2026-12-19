import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceCategory } from '../categories/entities/category.entity';

const ADDIS_SUB_CITIES = [
  'Bole',
  'Yeka',
  'Kirkos',
  'Arada',
  'Lideta',
  'Nifas Silk-Lafto',
  'Kolfe Keranio',
  'Gullele',
  'Lemi Kura',
  'Akaky Kaliti',
  'Addis Ketema',
];

export interface DraftRequestResult {
  categoryId: string;
  title: string;
  description: string;
  budgetHintEtb: number;
  urgency: 'normal' | 'urgent';
  subCity: string | null;
  addressDetails: string | null;
  transcript?: string;
}

@Injectable()
export class AiService {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(ServiceCategory)
    private readonly categoryRepo: Repository<ServiceCategory>,
  ) {}

  async draftServiceRequest(prompt: string): Promise<DraftRequestResult> {
    const cleanPrompt = prompt?.trim();
    if (!cleanPrompt || cleanPrompt.length < 4) {
      throw new BadRequestException('Please describe your problem briefly.');
    }

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }

    const model =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

    const categories = await this.categoryRepo.find();
    const categoryList = categories
      .map(
        (c) =>
          `- id: "${c.id}", name: "${c.name}", typicalStartingPriceEtb: ${c.typicalStartingPriceEtb}`,
      )
      .join('\n');

        const systemPrompt = `You help customers in Addis Ababa, Ethiopia create a service request.
Given a user message (in Amharic, Romanized Amharic/Amharish, or English), pick the BEST matching categoryId from this list ONLY:
${categoryList}

If the user mentions a sub-city or neighborhood in Addis Ababa, map it to ONE exact value from this list ONLY (or null if not mentioned):
${ADDIS_SUB_CITIES.join(', ')}

Return ONLY valid JSON with these exact keys:
{
  "categoryId": "one of the ids above",
    "title": "short clear title (3-6 words) written in the SAME language the user used (Amharic if they spoke/wrote Amharic, English if English)",
  "description": "clear 1-2 sentence problem description written in the SAME language the user used (Amharic if they spoke/wrote Amharic, English if English)",
  "budgetHintEtb": number (realistic ETB estimate based on typicalStartingPriceEtb and problem size),
  "urgency": "normal" or "urgent",
  "subCity": "one exact value from the sub-city list above, or null",
  "addressDetails": "specific neighborhood/landmark mentioned (e.g. Lamberet, Piassa, Bole Michael), or null"
}

User message: """${cleanPrompt}"""`;


    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new InternalServerErrorException(
        `AI request failed (${res.status}): ${errText.slice(0, 200)}`,
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    let parsed: Partial<DraftRequestResult>;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new InternalServerErrorException('AI returned invalid JSON');
    }

    const validIds = new Set(categories.map((c) => c.id));
    const fallbackCategory = categories[0];

    return {
      categoryId:
        parsed.categoryId && validIds.has(parsed.categoryId)
          ? parsed.categoryId
          : (fallbackCategory?.id ?? ''),
      title: String(parsed.title ?? cleanPrompt).slice(0, 80),
      description: String(parsed.description ?? cleanPrompt).slice(0, 500),
      budgetHintEtb:
        Number.isFinite(Number(parsed.budgetHintEtb)) &&
        Number(parsed.budgetHintEtb) > 0
          ? Math.round(Number(parsed.budgetHintEtb))
          : (fallbackCategory?.typicalStartingPriceEtb ?? 500),
      urgency: parsed.urgency === 'urgent' ? 'urgent' : 'normal',
            subCity:
        parsed.subCity && ADDIS_SUB_CITIES.includes(parsed.subCity)
          ? parsed.subCity
          : null,
      addressDetails:
        parsed.addressDetails && String(parsed.addressDetails).trim().length > 0
          ? String(parsed.addressDetails).trim().slice(0, 120)
          : null,
    };
  }
    async draftServiceRequestFromAudio(
    audioBase64: string,
    mimeType: string,
  ): Promise<DraftRequestResult & { transcript: string }> {
    const cleanAudio = audioBase64?.trim();
    if (!cleanAudio) {
      throw new BadRequestException('Audio data is required.');
    }

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }

    const model =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

    const categories = await this.categoryRepo.find();
    const categoryList = categories
      .map(
        (c) =>
          `- id: "${c.id}", name: "${c.name}", typicalStartingPriceEtb: ${c.typicalStartingPriceEtb}`,
      )
      .join('\n');

    const prompt = `Listen carefully to this voice message from a customer in Addis Ababa, Ethiopia (it may be in Amharic, Romanized Amharic, or English).
Pick the BEST matching categoryId from this list ONLY:
${categoryList}

If the user mentions a sub-city or neighborhood in Addis Ababa, map it to ONE exact value from this list ONLY (or null if not mentioned):
${ADDIS_SUB_CITIES.join(', ')}

Return ONLY valid JSON with these exact keys:
{
  "transcript": "exact short transcription of what the user said (in the original language)",
  "categoryId": "one of the ids above",
  "title": "short clear title (3-6 words, English)",
  "description": "clear 1-2 sentence problem description (English)",
  "budgetHintEtb": number (realistic ETB estimate based on typicalStartingPriceEtb and problem size),
  "urgency": "normal" or "urgent",
  "subCity": "one exact value from the sub-city list above, or null",
  "addressDetails": "specific neighborhood/landmark mentioned (e.g. Lamberet, Piassa, Bole Michael), or null"
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'audio/mp4',
                  data: cleanAudio,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new InternalServerErrorException(
        `AI audio request failed (${res.status}): ${errText.slice(0, 200)}`,
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    let parsed: Partial<DraftRequestResult & { transcript: string }>;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new InternalServerErrorException('AI returned invalid JSON');
    }

    const validIds = new Set(categories.map((c) => c.id));
    const fallbackCategory = categories[0];

    return {
      transcript: String(parsed.transcript ?? '').slice(0, 500),
      categoryId:
        parsed.categoryId && validIds.has(parsed.categoryId)
          ? parsed.categoryId
          : (fallbackCategory?.id ?? ''),
      title: String(parsed.title ?? 'Service Request').slice(0, 80),
      description: String(
        parsed.description ?? parsed.transcript ?? '',
      ).slice(0, 500),
      budgetHintEtb:
        Number.isFinite(Number(parsed.budgetHintEtb)) &&
        Number(parsed.budgetHintEtb) > 0
          ? Math.round(Number(parsed.budgetHintEtb))
          : (fallbackCategory?.typicalStartingPriceEtb ?? 500),
      urgency: parsed.urgency === 'urgent' ? 'urgent' : 'normal',
      subCity:
        parsed.subCity && ADDIS_SUB_CITIES.includes(parsed.subCity)
          ? parsed.subCity
          : null,
      addressDetails:
        parsed.addressDetails && String(parsed.addressDetails).trim().length > 0
          ? String(parsed.addressDetails).trim().slice(0, 120)
          : null,
    };
  }
    async draftQuotation(input: {
    title: string;
    description: string;
    subCity?: string;
    budgetHintEtb?: number;
  }): Promise<{
    suggestedPriceEtb: number;
    estimatedDuration: string;
    notes: string;
  }> {
    const title = input.title?.trim();
    if (!title) {
      throw new BadRequestException('Request title is required.');
    }

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }

    const model =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

    const prompt = `You are a helpful local service professional in Addis Ababa, Ethiopia preparing a quotation for a customer request.
Request Title: "${title}"
Description: "${input.description ?? ''}"
Sub-city: "${input.subCity ?? 'Addis Ababa'}"
Customer Budget Hint (ETB): ${input.budgetHintEtb ?? 'not specified'}

Pick estimatedDuration from one of: "1 hour", "1 - 2 hours", "2 - 3 hours", "Half day", "1 day".
Write "notes" (1-2 polite, clear sentences explaining what is included in the work) in the SAME language as the Request Title/Description (Amharic if Amharic, English if English).

Return ONLY valid JSON with these exact keys:
{
  "suggestedPriceEtb": number (fair realistic ETB price),
  "estimatedDuration": "one exact value from the list above",
  "notes": "short polite quotation note"
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new InternalServerErrorException(
        `AI quote failed (${res.status}): ${errText.slice(0, 200)}`,
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    let parsed: Partial<{
      suggestedPriceEtb: number;
      estimatedDuration: string;
      notes: string;
    }>;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new InternalServerErrorException('AI returned invalid JSON');
    }

    const validDurations = [
      '1 hour',
      '1 - 2 hours',
      '2 - 3 hours',
      'Half day',
      '1 day',
    ];

    return {
      suggestedPriceEtb:
        Number.isFinite(Number(parsed.suggestedPriceEtb)) &&
        Number(parsed.suggestedPriceEtb) > 0
          ? Math.round(Number(parsed.suggestedPriceEtb))
          : (input.budgetHintEtb ?? 800),
      estimatedDuration:
        parsed.estimatedDuration &&
        validDurations.includes(parsed.estimatedDuration)
          ? parsed.estimatedDuration
          : '1 - 2 hours',
      notes: String(parsed.notes ?? '').slice(0, 400),
    };
  }
    async draftServiceRequestFromImage(
    imageBase64: string,
    mimeType: string,
    note?: string,
  ): Promise<DraftRequestResult> {
    const cleanImage = imageBase64?.trim();
    if (!cleanImage) {
      throw new BadRequestException('Image data is required.');
    }

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }

    const model =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

    const categories = await this.categoryRepo.find();
    const categoryList = categories
      .map(
        (c) =>
          `- id: "${c.id}", name: "${c.name}", typicalStartingPriceEtb: ${c.typicalStartingPriceEtb}`,
      )
      .join('\n');

    const extraNote = note?.trim() ? `\nCustomer note: """${note.trim()}"""` : '';
    const prompt = `Look at this photo of a home/building maintenance issue in Addis Ababa, Ethiopia.${extraNote}
Pick the BEST matching categoryId from this list ONLY:
${categoryList}

If the customer note mentions a sub-city or neighborhood in Addis Ababa, map it to ONE exact value from this list ONLY (or null if not mentioned):
${ADDIS_SUB_CITIES.join(', ')}

Write "title" and "description" in the same language as the customer note (or English if no note is provided).

Return ONLY valid JSON with these exact keys:
{
  "categoryId": "one of the ids above",
  "title": "short clear title (3-6 words)",
  "description": "clear 1-2 sentence description of the visible issue and repair needed",
  "budgetHintEtb": number (realistic ETB estimate based on typicalStartingPriceEtb),
  "urgency": "normal" or "urgent",
  "subCity": "one exact value from the sub-city list above, or null",
  "addressDetails": "specific neighborhood/landmark if mentioned, or null"
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'image/jpeg',
                  data: cleanImage,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new InternalServerErrorException(
        `AI image request failed (${res.status}): ${errText.slice(0, 200)}`,
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    let parsed: Partial<DraftRequestResult>;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new InternalServerErrorException('AI returned invalid JSON');
    }

    const validIds = new Set(categories.map((c) => c.id));
    const fallbackCategory = categories[0];

    return {
      categoryId:
        parsed.categoryId && validIds.has(parsed.categoryId)
          ? parsed.categoryId
          : (fallbackCategory?.id ?? ''),
      title: String(parsed.title ?? 'Repair Request').slice(0, 80),
      description: String(parsed.description ?? '').slice(0, 500),
      budgetHintEtb:
        Number.isFinite(Number(parsed.budgetHintEtb)) &&
        Number(parsed.budgetHintEtb) > 0
          ? Math.round(Number(parsed.budgetHintEtb))
          : (fallbackCategory?.typicalStartingPriceEtb ?? 500),
      urgency: parsed.urgency === 'urgent' ? 'urgent' : 'normal',
      subCity:
        parsed.subCity && ADDIS_SUB_CITIES.includes(parsed.subCity)
          ? parsed.subCity
          : null,
      addressDetails:
        parsed.addressDetails && String(parsed.addressDetails).trim().length > 0
          ? String(parsed.addressDetails).trim().slice(0, 120)
          : null,
    };
  }
    async chat(message: string): Promise<{ reply: string }> {
    const clean = message?.trim();
    if (!clean) {
      throw new BadRequestException('Message is required.');
    }

    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new InternalServerErrorException('GEMINI_API_KEY is not configured');
    }

    const model =
      this.config.get<string>('GEMINI_MODEL') || 'gemini-3.5-flash-lite';

    const categories = await this.categoryRepo.find();
    const categoryText = categories
      .map((c) => `${c.name} (from ETB ${c.typicalStartingPriceEtb})`)
      .join(', ');

    const pros: Array<{
      fullName: string;
      subCity: string;
      rating: string;
      completedJobs: number;
    }> = await this.categoryRepo.manager.query(
      `SELECT "fullName", "subCity", rating::text AS rating, "completedJobs"
       FROM users
       WHERE "isVerified" = true AND "isProviderActive" = true AND COALESCE(is_suspended, false) = false
       ORDER BY rating DESC
       LIMIT 10`,
    );

    const prosText =
      pros.length > 0
        ? pros
            .map(
              (p) =>
                `- ${p.fullName} (${p.subCity}, rating ${p.rating}, ${p.completedJobs} jobs)`,
            )
            .join('\n')
        : 'No verified providers are currently listed.';

    const prompt = `You are the friendly AI assistant for "LocalService Ethiopia", an app in Addis Ababa where users hire verified local professionals or offer their own skills.

How the app works:
- Explore tab: browse verified pros by category or sub-city.
- Requests tab: post a service request (or use AI text/voice/photo draft), compare quotes, accept a booking, track progress, approve completion, rate the pro, and pay safely via Chapa (Telebirr, CBE Birr, M-Pesa, cards).
- My Work tab: pros view incoming requests, send quotes (with AI quote draft), manage jobs, and see when payment is received.
- Profile tab: add skills and portfolio posts so the admin can verify you and list you in Explore.

Current categories: ${categoryText}

Currently verified pros:
${prosText}

Answer briefly (2-4 sentences) and accurately in the SAME language the user writes (Amharic, Romanized Amharic/Amharish, or English). Do NOT invent providers or prices not listed above.

User question: """${clean}"""`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4 },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new InternalServerErrorException(
        `AI chat failed (${res.status}): ${errText.slice(0, 200)}`,
      );
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    return { reply };
  }
}
