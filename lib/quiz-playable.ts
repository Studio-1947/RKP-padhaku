export type QuizItem = { id: string; question_hi: string; question_en: string; options: string[]; options_en?: string[] };

/** The scoring endpoint accepts exactly eight answers. */
export const ROUND = 8;

const isPlaceholder = (option: string) => /^(option\s*)?[a-f1-6]$/i.test(option.trim());
// The exam import lost the real choices of "match the lists", "arrange in order"
// and "A, B, C only" questions, and left exam headers inside some answers.
const isBroken = (question: QuizItem) => /सूची|सुमेलित|मिलान|अनुक्रम|आरोही|क्रम में|सही क्रम/.test(question.question_hi)
  || /(^|[\s(])A[.)]\s*\S[\s\S]*[\s(]B[.)]/.test(question.question_hi)
  || question.options.some((option) => /UGC|Shift|\d{1,2}\s*:\s*\d{2}/i.test(option));
const isShort = (question: QuizItem) => question.question_hi.length <= 230 && question.options.every((option) => option.length <= 90);

/** Questions a visitor can really answer; empty when there are too few for a round. */
export function playable(questions: QuizItem[]) {
  const sound = questions.filter((question) => question.options.length > 1 && !question.options.every(isPlaceholder) && !isBroken(question));
  const short = sound.filter(isShort);
  return [short, sound].find((pool) => pool.length >= ROUND) ?? [];
}
