import type { EmotionKey } from "@/lib/emotion/types";

/**
 * Keyword heuristic used ONLY by the mock agent to decide which emotion to
 * "feel" in response to a message. This is a stand-in for the real model's
 * judgement — it is not the frontend's source of truth. The UI changes emotion
 * only when it receives a `set_emotion` tool call.
 */
const DETECT: Array<[EmotionKey, string[]]> = [
  [
    "angry",
    [
      "angry",
      "furious",
      "hate",
      "unacceptable",
      "stupid",
      "terrible",
      "awful",
      "mad",
      "worst",
      "ridiculous",
      // Spanish
      "enojado",
      "enojada",
      "furioso",
      "odio",
      "inaceptable",
      "terrible",
      "horrible",
      "pésimo",
      "peor",
      "ridículo",
    ],
  ],
  [
    "excited",
    [
      "excited",
      "amazing",
      "incredible",
      "can't wait",
      "cant wait",
      "awesome",
      "let's go",
      "lets go",
      "yes!!",
      "wow",
      "epic",
      // Spanish
      "emocionado",
      "emocionada",
      "increíble",
      "no puedo esperar",
      "vamos",
      "genial",
      "épico",
      "guau",
    ],
  ],
  [
    "happy",
    [
      "happy",
      "love",
      "great",
      "beautiful",
      "wonderful",
      "thank",
      "good job",
      "nice",
      "glad",
      "perfect",
      // Spanish
      "feliz",
      "encanta",
      "genial",
      "hermoso",
      "maravilloso",
      "gracias",
      "buen trabajo",
      "perfecto",
      "contento",
      "contenta",
    ],
  ],
  [
    "sad",
    [
      "sad",
      "sorry",
      "hurt",
      "lonely",
      "cry",
      "depressed",
      "miss",
      "lost",
      "tired",
      "hard day",
      // Spanish
      "triste",
      "perdón",
      "lo siento",
      "solo",
      "sola",
      "llorar",
      "deprimido",
      "deprimida",
      "extraño",
      "cansado",
      "cansada",
    ],
  ],
  [
    "curious",
    [
      "why",
      "how",
      "what if",
      "curious",
      "wonder",
      "interesting",
      "explain",
      "tell me",
      "?",
      // Spanish
      "por qué",
      "cómo",
      "qué pasa si",
      "curioso",
      "curiosa",
      "interesante",
      "explica",
      "cuéntame",
      "¿",
    ],
  ],
];

export function detectEmotion(text: string): EmotionKey {
  const t = text.toLowerCase();
  for (const [emotion, keywords] of DETECT) {
    for (const keyword of keywords) {
      if (t.includes(keyword)) return emotion;
    }
  }
  return "neutral";
}
