import type { Cheerio, CheerioAPI } from "cheerio";
import type { Element } from "domhandler";
import type { Question } from "./types";

export const compact = (value: string) => value.replace(/\s+/gu, " ").trim();

// Mirror the two public FAQ layouts. A question-shaped call to action or
// an article heading outside a question section is not a FAQ entry.
export function questionFields($: CheerioAPI) {
  const questions: (Question & { prompt: Cheerio<Element>; paragraph: Cheerio<Element> })[] = [];
  const exclude = '[hidden],[aria-hidden=true],script,style,template,noscript';
  const selector = $("main").length ? "main h2, main h3, main details > summary" : "h2, h3, details > summary";
  let inQuestions = false;
  $(selector).each((_, element) => {
    const item = $(element);
    if (item.closest(exclude).length) return;
    const label = item.clone();
    label.find(exclude).remove();
    const question = compact(label.text());
    if (item.is("h2")) {
      inQuestions = /\b(?:faq|faqs|questions?)\b/i.test(question);
      return;
    }
    if (!question.endsWith("?") || (!item.is("summary") && !inQuestions)) return;
    const paragraph = item.next("p");
    if (!paragraph.length || paragraph.is("[hidden],[aria-hidden=true]")) return;
    const copy = paragraph.clone();
    copy.find(exclude).remove();
    const answer = compact(copy.text());
    if (answer) questions.push({ question, answer, prompt: item, paragraph });
  });
  return questions;
}

export function visibleQuestions($: CheerioAPI): Question[] {
  return questionFields($).map(({ question, answer }) => ({ question, answer }));
}
