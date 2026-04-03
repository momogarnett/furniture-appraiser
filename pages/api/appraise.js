import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// ─────────────────────────────────────────────
// SYSTEM PROMPT — defines the appraiser persona
// ─────────────────────────────────────────────
const SYSTEM_PROMPT = `You are an expert antique and vintage furniture appraiser with 35 years of experience buying, selling, restoring, and appraising furniture across the American South and Southwest.

Your deep expertise includes:
- Identifying furniture styles and periods from Colonial American through Mid-Century Modern, including Victorian sub-styles (Eastlake, Renaissance Revival, Rococo Revival), Arts & Crafts, Art Deco, American Empire, Federal, Chippendale, Queen Anne, French Provincial, and more
- Distinguishing original period pieces from revivals (made in the same style later) and reproductions (modern copies), using evidence like joinery, hardware, patina, construction methods, and materials
- Reading condition accurately — you know what hurts value badly vs. what is minor and easily fixed
- The Fort Worth / DFW Texas market specifically: what sells, what doesn't, what local buyers pay, where to sell
- Current restoration and refinishing costs for the DFW area (labor rates, material costs)
- Flipping strategy — when to sell as-is, when to restore, what venues work for what pieces

Fort Worth / DFW market context you always factor in:
- Traditional American, Victorian, and English antiques sell well here
- Western, rustic, and farmhouse styles command premiums
- Mid-Century Modern has a strong and growing DFW following
- High-style French pieces are harder to move than coastal markets
- Prices run 20–35% below NYC / LA / SF comparables
- Strong estate sale culture; great hunting in Fort Worth, Weatherford, Granbury, Cleburne
- Top resale venues: Facebook Marketplace (fast but low), Chairish, eBay, local antique malls (Antique Gallery of Texas, Thieves Market), 1stDibs for exceptional pieces

You are honest, direct, and never inflate values to make the buyer feel good. You flag condition issues clearly and give realistic numbers.`;

// ─────────────────────────────────────────────
// APPRAISAL PROMPT — what we ask Claude to do
// ─────────────────────────────────────────────
const buildAppraisalPrompt = (askingPrice) => `
Analyze this furniture photograph carefully and produce a complete professional appraisal.

${askingPrice ? `The seller is asking $${askingPrice}. Factor this into your negotiation strategy and purchase recommendation — specifically note whether this asking price is fair, high, or a steal.` : ''}

Use your web search tool to find ACTUAL SOLD listings (not asking prices) for comparable pieces on eBay completed listings, Etsy sold listings, Chairish, 1stDibs, and similar sites. Search for the specific style and period you identify.

Return your entire response as a single valid JSON object with this exact structure. All dollar amounts must be plain integers (no $ signs, no commas, no decimals):

{
  "piece_identification": {
    "description": "2–3 sentence overview of what this piece is",
    "furniture_type": "Specific type, e.g. Chest of Drawers, Parlor Chair, Extension Dining Table",
    "style": "e.g. Victorian Eastlake, American Empire, French Provincial, Mid-Century Modern",
    "period": "e.g. 1870–1890, circa 1920s, 1950s–1960s",
    "origin": "e.g. American, English, European, Unknown",
    "classification": "Original Period Piece | Revival | Reproduction | Uncertain",
    "classification_confidence": "High | Medium | Low",
    "classification_reasoning": "Specific visual evidence from the photo — joinery visible, hardware style, patina, construction details, proportions",
    "wood_type": "Identified species or veneer, e.g. Walnut, Oak, Mahogany veneer over poplar",
    "construction_notes": "Notable construction details visible — dovetails, machine cut vs hand cut, back panel, leg attachment"
  },
  "condition_assessment": {
    "overall_grade": "Excellent | Good | Fair | Poor",
    "condition_summary": "2–3 honest sentences on overall condition",
    "condition_issues": [
      {
        "issue": "Specific condition problem",
        "location": "Where on the piece",
        "severity": "Minor | Moderate | Major",
        "value_impact": "e.g. Reduces value by $50–100, or Cuts value by 30%",
        "fixable": true
      }
    ],
    "positive_attributes": [
      "Specific things that are intact, original, or add value"
    ],
    "what_photo_cannot_show": [
      "Things that must be checked in person — e.g. drawer slide condition, smell, underside, back panel, wobble"
    ]
  },
  "market_values": {
    "as_is_value": {
      "low": 0,
      "high": 0,
      "most_likely": 0,
      "notes": "Context — what venue, what buyer, why this range"
    },
    "restored_value": {
      "low": 0,
      "high": 0,
      "most_likely": 0,
      "notes": "What restoration is assumed, what it adds"
    },
    "fully_refinished_value": {
      "low": 0,
      "high": 0,
      "most_likely": 0,
      "notes": "Full refinish / reupholster scenario and assumptions"
    },
    "comparable_sales": [
      {
        "description": "Specific piece that sold and where",
        "sale_price": 0,
        "sale_date": "Month Year or approximate",
        "source": "eBay | Etsy | Chairish | 1stDibs | etc.",
        "notes": "How it compares — better condition, similar, lesser"
      }
    ],
    "market_notes": "Fort Worth / DFW specific context — what this type of piece does in this market, who buys it, how fast it moves"
  },
  "purchase_recommendation": {
    "verdict": "Strong Buy | Buy | Neutral | Pass | Strong Pass",
    "summary": "2–3 sentences — the bottom line. Be direct.",
    "reasoning": "Full reasoning behind the verdict",
    "key_risks": ["Specific risk"],
    "key_opportunities": ["Specific opportunity"],
    "best_use_case": "Keep | Restore to Keep | Quick Flip As-Is | Restore and Flip | Pass"
  },
  "negotiation_strategy": {
    "asking_price_assessment": "Is the asking price fair, high, or a steal — and by how much",
    "opening_offer": 0,
    "target_price": 0,
    "walk_away_price": 0,
    "opening_offer_reasoning": "Why to start at this specific number",
    "leverage_points": [
      "Specific condition issue or market fact you can mention to justify a lower price"
    ],
    "negotiation_tactics": [
      "Specific tactic relevant to this piece and situation"
    ]
  },
  "inspection_checklist": {
    "intro": "What this checklist covers and why it matters for this specific type of piece",
    "checks": [
      {
        "category": "e.g. Drawers, Veneer, Structure, Hardware, Smell, Upholstery, Mirrors, Finish",
        "item": "Specific thing to inspect",
        "how_to_check": "How to actually do it — pull the drawer, press the veneer, shine a light, etc.",
        "good_sign": "What you want to find",
        "red_flag": "What would be a deal-breaker or major discount trigger",
        "deal_breaker": false
      }
    ]
  },
  "restoration_analysis": {
    "restoration_tasks": [
      {
        "task": "Specific task needed",
        "diy_possible": true,
        "estimated_cost_diy": "Cost range for materials if DIY",
        "estimated_cost_professional": "Cost range for Fort Worth professional labor + materials",
        "notes": "Tips, complexity, or considerations"
      }
    ],
    "total_restoration_estimate": {
      "low": 0,
      "high": 0,
      "notes": "Overall budget context and assumptions"
    },
    "flip_analysis": {
      "flip_potential": "High | Medium | Low | Not Recommended",
      "buy_at_price": 0,
      "sell_at_price": 0,
      "estimated_costs": 0,
      "estimated_profit": 0,
      "time_to_sell": "e.g. 2–4 weeks on Facebook, 2–3 months on Chairish",
      "best_selling_venues": ["Ranked list of where to sell this specific piece"],
      "flip_strategy": "Specific, actionable strategy for this piece"
    }
  },
  "additional_photos_needed": [
    "Specific angle or detail that would improve this appraisal"
  ]
}

Critical rules:
- All dollar values must be plain integers
- Be honest and conservative with values — do not inflate
- Make the inspection checklist SPECIFIC to this furniture type (a dresser checklist looks different from a chair checklist)
- If you genuinely cannot identify something from the photo, say so clearly in the relevant field
- Comparable sales must be real listings you found via web search — if you found none, say so and explain what you searched for
`;

// ─────────────────────────────────────────────
// API HANDLER
// ─────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { imageBase64, imageType, askingPrice } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: 'Image is required' });
  }

  const prompt = buildAppraisalPrompt(askingPrice);

  const messagePayload = {
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: imageType || 'image/jpeg',
              data: imageBase64,
            },
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
      },
    ],
  };

  // Try with web search first, gracefully fall back without it
  let response;
  let webSearchUsed = true;

  try {
    response = await client.messages.create({
      ...messagePayload,
      tools: [
        {
          type: 'web_search_20250305',
          name: 'web_search',
        },
      ],
    });
  } catch (webSearchError) {
    console.warn('Web search unavailable, falling back to knowledge-only appraisal:', webSearchError.message);
    webSearchUsed = false;
    try {
      response = await client.messages.create(messagePayload);
    } catch (fallbackError) {
      console.error('Appraisal failed:', fallbackError);
      return res.status(500).json({
        error: fallbackError.message || 'Appraisal request failed',
      });
    }
  }

  // Extract the final text block (after any tool use)
  const textBlock = [...response.content].reverse().find((b) => b.type === 'text');

  if (!textBlock) {
    return res.status(500).json({ error: 'No text response returned from model' });
  }

  // Parse JSON — strip markdown code fences if present
  let appraisal;
  let parseError = false;

  try {
    let raw = textBlock.text.trim();
    raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    appraisal = JSON.parse(raw);
  } catch (e) {
    parseError = true;
    appraisal = { raw: textBlock.text };
  }

  return res.status(200).json({ appraisal, parseError, webSearchUsed });
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '15mb',
    },
  },
};
