import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { appraisal, askingPrice } = req.body;

  if (!appraisal) {
    return res.status(400).json({ error: 'Appraisal data is required' });
  }

  const id = appraisal.piece_identification || {};
  const condition = appraisal.condition_assessment || {};
  const strategy = appraisal.negotiation_strategy || {};

  const pieceDesc = id.description || 'this piece of furniture';
  const furnitureType = id.furniture_type || 'furniture';
  const style = id.style || '';
  const grade = condition.overall_grade || 'unknown';
  const issues = (condition.condition_issues || []).map((i) => `- ${i.issue} (${i.severity})`).join('\n');
  const leverage = (strategy.leverage_points || []).map((l) => `- ${l}`).join('\n');
  const tactics = (strategy.negotiation_tactics || []).join(', ');

  const openingOffer = strategy.opening_offer;
  const targetPrice = strategy.target_price;
  const walkAway = strategy.walk_away_price;
  const askingAssessment = strategy.asking_price_assessment || '';

  const prompt = `Write a practical, natural-sounding negotiation script for buying this piece of furniture.

CONTEXT:
- Piece: ${pieceDesc} (${style} ${furnitureType})
- Condition grade: ${grade}
- Asking price: ${askingPrice ? '$' + askingPrice : 'not specified'}
- Asking price assessment: ${askingAssessment}
- My opening offer: $${openingOffer || 'TBD'}
- My target price: $${targetPrice || 'TBD'}
- My walk-away price: $${walkAway || 'TBD'}

CONDITION ISSUES I CAN USE AS LEVERAGE:
${issues || 'None identified from photo'}

OTHER LEVERAGE POINTS:
${leverage || 'None specified'}

RECOMMENDED TACTICS:
${tactics || 'Standard negotiation'}

ABOUT THE BUYER:
This is someone who loves antiques and furniture — she buys, refinishes, and reupholsters pieces. She knows what she's looking at and can spot issues. She's not a dealer trying to lowball; she genuinely loves the pieces she buys. She's warm and friendly, not confrontational.

Write a realistic script in the first person ("I..."). It should sound like a real conversation, not a sales manual. Include:

OPENING (when first seeing the piece):
What to say to show genuine interest without tipping your hand on how much you love it.

DURING INSPECTION:
Natural things to say out loud while checking condition — diplomatically naming issues ("I notice..." not "This is damaged"). This builds leverage without being rude.

MAKING THE OFFER:
How to make the opening offer naturally. Reference 1–2 specific issues to justify the number. Don't be apologetic about it.

IF THEY HOLD FIRM OR COUNTER:
How to respond to a counter-offer. How to move toward the target price in steps.

IF THEY WON'T BUDGE PAST THE WALK-AWAY PRICE:
What to say to walk away gracefully — leave the door open in case they change their mind.

CLOSING (when you reach a deal):
Short, warm close.

Keep it conversational. Short paragraphs. No bullet points inside the script sections — write it as actual dialogue and narration.`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    const script = response.content[0]?.text || '';
    return res.status(200).json({ script });
  } catch (error) {
    console.error('Negotiation script error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate script' });
  }
}
