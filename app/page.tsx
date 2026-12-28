import { Kiosk } from "@/components/kiosk/kiosk";
import library from "@/Hindi_Literary_100_Samples.json";
import { quizQuestions } from "@/lib/quiz-data";

// Runs on the server: the answer key is dropped before anything reaches the browser.
const quiz = quizQuestions.map(({ id, question, options }) => ({
  id, question_hi: question.hi, question_en: question.en,
  options: options.map((option) => option.hi), options_en: options.map((option) => option.en),
}));

export default function Home() {
  return <Kiosk passages={library.samples} quiz={quiz} />;
}
