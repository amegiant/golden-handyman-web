import sanitize from "sanitize-html";
import { marked } from "marked";
import { business } from "../config/business.ts";

const localMedia = /^\/(?:media|wp-content\/uploads\/\d{4}\/\d{2})\/[a-z0-9_.-]+\.(?:avif|webp|png|jpe?g)$/i;
const vectorTags = ["svg", "g", "rect", "line", "path", "circle", "ellipse", "polygon", "polyline"];
const vectorAttrs = [
  "viewBox", "height", "width", "d", "cx", "cy", "x", "y", "x1", "y1", "x2", "y2",
  "points", "r", "rx", "ry", "fill", "stroke", "stroke-linecap", "stroke-linejoin",
  "stroke-width", "fill-rule", "transform",
];

export const contactFields = {
  phone: business.phone,
  tel: business.tel,
  sms: business.sms,
  email: business.email,
  street: business.address.street,
  zip: business.address.zip,
  open: business.hours.open,
  closed: business.hours.closed,
  warrantymax: business.warranty.maximum,
  warrantyterm: business.warranty.duration,
  warrantygeneral: business.warranty.general,
  warrantylarge: business.warranty.large,
  ...business.ratings,
  reviews: business.reviews,
  clients: business.clients,
};

export function expandContacts(text: string) {
  return text.replace(/\{\{business\.([a-z]+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(contactFields, key)) throw new Error("Unknown business field");
    return contactFields[key as keyof typeof contactFields];
  });
}

// Content is data. It cannot install scripts, post forms, load a remote
// resource or embed executable MDX. Only reviewed, local media may render.
export function cleanMarkup(html: string) {
  return sanitize(html, {
    allowedTags: [
      "a", "article", "aside", "blockquote", "br", "dd", "details", "div", "dl", "dt", "em",
      "figure", "figcaption", "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr",
      "img", "li", "mark", "nav", "ol", "p", "picture", "section", "small", "source", "span",
      "strong", "b", "i", "sub", "summary", "sup", "time", "ul", "table", "tbody", "tr", "th", "td",
      "code", "pre", ...vectorTags,
    ],
    allowedAttributes: {
      "*": ["id", "class", "lang", "aria-label", "aria-labelledby", "aria-current", "aria-hidden", "data-page",
        "data-assembly-candidate", "data-assembly-navigation-candidate"],
      ...Object.fromEntries(vectorTags.map(tag => [tag, vectorAttrs])),
      a: ["href", "rel", "title"],
      time: ["datetime"],
      img: ["src", "width", "height", "alt", "loading", "decoding", "fetchpriority"],
      source: ["srcset", "type"],
      details: ["open"],
    },
    allowedSchemes: ["https", "mailto", "tel", "sms"],
    allowProtocolRelative: false,
    parser: { lowerCaseAttributeNames: false },
    transformTags: {
      "*": (tagName, attribs) => {
        for (const [key, value] of Object.entries(attribs)) {
          // Retain only the public layout selectors used by the reviewed style bank.
          if (key === "data-assembly-candidate" && !/^ASM-S(?:02|04|05|06|12|14|18|19)$/.test(value)) delete attribs[key];
          if (key === "data-assembly-navigation-candidate" && !/^ASM-S(?:01|05|07|15)-brands$/.test(value)) delete attribs[key];
          if ((key === "src" || key === "srcset") && !localMedia.test(value)) delete attribs[key];
          if ((key === "fill" || key === "stroke") && !/^(?:#[\da-f]{3,8}|currentColor|none|black|white)$/i.test(value)) delete attribs[key];
          if (key === "viewbox") attribs.viewBox = value;
          if (key === "href" && /[\\\0-\x1f]/.test(value)) delete attribs[key];
        }
        return { tagName, attribs };
      },
    },
    exclusiveFilter: frame => frame.tag === "img" && !frame.attribs.src
      || frame.tag === "source" && !frame.attribs.srcset,
  });
}

export function renderMarkdown(source: string) {
  return cleanMarkup(marked.parse(expandContacts(source), { async: false, gfm: true }));
}
