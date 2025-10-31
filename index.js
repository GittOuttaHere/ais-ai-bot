import express from "express";

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const PORT = process.env.PORT || 3000;
const VERSION = "v1.0 " + new Date().toISOString(); // change when you redeploy

/* ------------------------- Content libraries ------------------------- */

const POS = [
  "Yes, and Finance approves this message.",
  "Affirmative. Budget impact: negligible, vibes: material.",
  "Do it. Consider this pre-approved up to $0.00.",
  "Strong yes — treat as a One Time Cost in the heart.",
  "Proceed. This clears Investment Committee. More Hot Dogs 🌭."
];

const NEUTRAL = [
  "Reply hazier than an IPA; re-run model after lunch.",
  "Ask again post-BOD.",
  "Outlook mixed; hedge with hot dogs 🌭.",
  "Could go either way — scenario plan in a GSheet.",
  "Parking lot that; we’ll circle back in Q5.",
];

const NEG = [
  "No (per GAAP and common sense).",
  "Let’s revisit that after we Evolve The Model.",
  "Negative. AWS cost says ‘please don’t’.",
  "Doesn't pass the sniff test... need more data.",
  "Hard pass. That’s crazier than CEBITDA."
];

// GAAP mode: always-negative, finance-speak bank
const GAAP_NEG = [
  "No — does not clear the materiality threshold; recommend deferral.",
  "Decline. Unit economics unresolved and accretive impact doubtful.",
  "No — recognize the risk now, not the optimism later.",
  "Not under GAAP: classify this under *non-GAAP wishful thinking*.",
  "Hard no — cash flow profile fails the sniff test; NPV < 0.",
  "Decline — variance too high; Audit Committee would roast us.",
  "No — budget already allocated; treat as unplanned OPEX.",
  "Negative — guidance impact would be non-trivial and dilutive."
];

const CFO_EASTEREGGS = [
  "I want to respond more thoughtfully, but I’m trying to save on AWS expense.",
  "This message is amortized over 36 months of memes.",
  "Per our model: meetings ↓ 10% → joy ↑ 200 bps.",
  "Or… what if we didn’t do that?",
  "Maybe Karaoke will yield the answer?",
  "I was AI before AI was cool."
];

const CORPORATE_JARGON = [
  "There's more wood to chop here.",
  "We can’t boil the ocean, but we can simmer a pond.",
  "Leveraging synergies across cross-functional resources is accretive to bandwidth (but not clarity).",
  "Net-net: low burn, high learn."
];

const ROASTS = [
  "Consider cutting scope until it fits on a fortune cookie.",
  "Great idea — let’s circle back in Q5.",
  "Ship it first, write the strategy later. Sounds foolproof.",
  "Budget request denied: line item ‘vibes’ lacks backup.",
  "That’s crazier than CEBITDA.",
  "Bold strategy. Let’s rename it to ‘Phase Never’.",
  "I re-ran your numbers and the math is on PTO.",
  "Let’s A/B test that against ‘do literally anything else’.",
  "Strong conviction, weak evidence — my favorite combo."
];

const BLESSINGS = [
  "Approved: ✨ green lights, low burn, high ROI on happiness.",
  "May your forecasts reconcile and your hot dogs be abundant 🌭.",
  "I hereby grant +10% productivity and +200 bps morale.",
  "Blessed and booked. Proceed with extreme delight."
];

const DADJOKES = [
  "Why did the CFO cross the road? To capitalize the other side.",
  "I only know 25 letters. I don’t know YTD.",
  "Our cash is like a good pun: it just keeps delivering.",
  "Budget jokes? I’ve got a *line item* for that.",
  "Cash flow walked into a bar… then immediately left because the terms were net-90.",
  "Why did the balance sheet break up with the income statement? It couldn’t handle the depreciation.",
  "I wanted to start a joke about goodwill impairment, but the value just wasn’t there.",
  "Why did the CFO bring a ladder to the meeting? He wanted to raise the bar.",
  "I proposed a new KPI: laughs per spreadsheet. Low uptake so far.",
  "Why did the CFO go to the gym? He wanted to *work out* his budget.",
  "When is the last time you saw a CFO at a comedy club? *Never* — they’re too busy laughing at the numbers."
];

const DELEGATE_TARGETS = [
  "@Swapna Manne",
  "@emadrigal",
  "@Brandon McGraw",
  "@Jeff Hasselo",
  "@caitlinlenhart"
];

const DELEGATE_TEMPLATES = [
  (name) => `Adding ${name} to help.`,
  (name) => `I’ve copied ${name} who will take over this project.`,
  (name) => `${name}, consider this officially your problem.`
];

/* ------------------------------ Helpers ------------------------------ */

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const isQuestion = (s) => /(\?$)|^(should|what|how|when|why|will|can)\b/i.test((s || "").trim());

function eightBall() {
  const r = Math.random();
  if (r < 0.45) return pick(POS);
  if (r < 0.75) return pick(NEUTRAL);
  return pick(NEG);
}

/**
 * addFlair:
 * Ensures at most ONE extra line of flair per answer, on its own line.
 * The flair can be:
 *  - an italicized CFO aside, OR
 *  - an italicized corporate-jargon quip, OR
 *  - an italicized delegation line (IF contextually allowed: public, 8-ball-ish, no @mentions, not in roast/bless/dad-joke/help, and not disabled)
 * If none are chosen by the random roll, returns the original text unchanged.
 */
function addFlair(t, ctx) {
  const { privacy, mode, rawText, noDelegate } = ctx;
  const isEightBallish = mode === "gaap" || isQuestion(rawText || "");
  const hasMentions = /[@#]/.test(rawText || "");

  const canDelegate =
    !noDelegate &&
    privacy === "in_channel" &&
    isEightBallish &&
    !["roast", "bless", "dadjoke", "help"].includes(mode) &&
    !hasMentions;

  const roll = Math.random();
  if (roll < 0.30) {
    // CFO easter egg
    return `${t}\n\n_${pick(CFO_EASTEREGGS)}_`;
  } else if (roll < 0.55) {
    // Corporate jargon
    return `${t}\n\n_${pick(CORPORATE_JARGON)}_`;
  } else if (roll < 0.70 && canDelegate) {
    // Delegation as italicized flair
    const name = pick(DELEGATE_TARGETS);
    const line = pick(DELEGATE_TEMPLATES)(name);
    return `${t}\n\n_${line}_`;
  }
  return t; // No flair
}

function extractMention(rawText) {
  const raw = rawText || "";
  const real = raw.match(/<[@#][A-Z0-9]+>/i);
  if (real) return real[0];
  const plain = raw.match(/@\w[\w.-]*/);
  if (plain) return plain[0];
  return null;
}

const sign = (t) => `${t}\n\n— Andy (bot)`;

let lastDisclaimerDate = null;
function maybeAppendDailyDisclaimer(t) {
  const today = new Date().toISOString().slice(0, 10);
  if (lastDisclaimerDate !== today) {
    lastDisclaimerDate = today;
    const disclaimer = "👻 *DISCLAIMER: This is the ghost of Andy.* This is not financial advice.";
    return `${t}\n\n_${disclaimer}_`;
  }
  return t;
}

// Parser (accepts "dad joke" / "dad-joke" / "dadjoke")
function parseInput(textRaw) {
  let raw = (textRaw || "").trim();
  let privacy = "in_channel";
  let echo = false;
  let noDelegate = false;

  raw = raw.replace(/\s+--private\b/i, m => { privacy = "ephemeral"; return ""; });
  raw = raw.replace(/\s+--echo\b/i, m => { echo = true; return ""; });
  raw = raw.replace(/\s+--no-delegate\b/i, m => { noDelegate = true; return ""; });
  raw = raw.trim();

  const MODES = new Set(["help", "roast", "bless", "gaap", "dadjoke", "dad-joke", "dad"]);
  let mode = null;

  let [first, ...rest] = raw.split(/\s+/);
  if (first) {
    let cleaned = first.replace(/^["'“”‘’]+|["'“”‘’:]+$/g, "").toLowerCase();
    if (MODES.has(cleaned)) {
      if (cleaned === "dad" || cleaned === "dad-joke") cleaned = "dadjoke";
      mode = cleaned;
      raw = rest.join(" ").trim();
    }
  }
  if (!mode) {
    const m = raw.match(/\b(help|roast|bless|gaap|dad(?:-|\s*)joke)\b/i);
    if (m) {
      let found = m[1].toLowerCase().replace(/(?:-|\s*)joke$/, "joke"); // normalize "dad joke" / "dad-joke"
      if (found.startsWith("dad")) found = "dadjoke";
      mode = found;
      raw = raw.replace(new RegExp(`\\b${m[1]}\\b`, "i"), "").trim();
    }
  }

  return { text: raw, mode, privacy, echo, noDelegate, rawText: (textRaw || "").trim() };
}

/* ---------- Slack-safe error handling ---------- */

function withTimeout(promise, ms, fallbackText) {
  let id;
  const timeout = new Promise((resolve) => {
    id = setTimeout(() => {
      resolve({
        response_type: "ephemeral",
        text: fallbackText || "👻 Andy is sleeping. Try again soon."
      });
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(id));
}

function safeSlash(handler) {
  return async (req, res) => {
    try {
      const result = await withTimeout(
        Promise.resolve().then(() => handler(req)),
        2500,
        "👻 Andy is sleeping. This is not financial advice, but maybe ask again?"
      );
      return res.status(200).json(result);
    } catch (err) {
      console.error("Slash error", err);
      return res.status(200).json({
        response_type: "ephemeral",
        text: "👻 Andy tripped over a spreadsheet. Try again soon."
      });
    }
  };
}

/* -------------------------------- Routes -------------------------------- */

app.post("/slash", safeSlash(async (req) => {
  const { text: raw } = req.body || {};
  const { text, mode, privacy, echo, noDelegate, rawText } = parseInput(raw || "");

  let output = "";

  if (mode === "help") {
    const body = sign(maybeAppendDailyDisclaimer(
      `*AI’s AI Bot — Magic 8-Ball (CFO edition)*
• Ask a question:
  – \`/ai Should we make the [X] investment?\`
  – \`/ai gaap Should we make the Q4 budget cut?\`
• Modes: \`roast\`, \`bless\`, \`gaap\`, \`dad joke\`
  – \`/ai roast @user\`  • \`/ai bless #team\`
• Privacy: add \`--private\` for an ephemeral reply
• Extras: \`--echo\` (show your prompt), \`--no-delegate\` (disable delegation)
• Daily: ghost-of-Andy disclaimer appears once per day.`
    ));
    return { response_type: privacy, text: body };
  }

  if (mode === "roast") {
    const target = extractMention(rawText);
    if (!target) {
      let msg = "Please tag someone to roast, e.g. `/ai roast @jeff`.";
      msg = maybeAppendDailyDisclaimer(msg);
      msg = sign(msg);
      return { response_type: "ephemeral", text: msg };
    }
    const line = pick(ROASTS);
    output = `${target} — ${line}`;
  } else if (mode === "bless") {
    output = pick(BLESSINGS);
  } else if (mode === "dadjoke") {
    output = pick(DADJOKES);
  }
  // Monty Python easter egg
  else if (/swallow/i.test(text) && /velocity|airspeed|speed/i.test(text)) {
    const reply = [
      "What do you mean? An African or European swallow?",
      "Are you suggesting coconuts migrate? 🥥🐦",
      "Well, I don’t know that! *Aaaaaaah!* 💀",
      "This question has caused many a CFO to be hurled into the gorge of eternal audit."
    ];
    let body = pick(reply);
    body = maybeAppendDailyDisclaimer(body);
    body = sign(body);
    return { response_type: privacy, text: body };
  }
  // GAAP mode → always negative with finance speak (no extra flair)
  else if (mode === "gaap") {
    output = pick(GAAP_NEG);
  }
  // Standard 8-ball for normal questions (with one flair max)
  else if (isQuestion(text)) {
    output = addFlair(eightBall(), { privacy, mode, rawText, noDelegate });
  } else {
    const guidance =
      "*Ask me a question to get an answer.* " +
      "End your prompt with '?' or start with should/what/how/when/why/will/can.\n" +
      "Examples:\n" +
      "• `/ai Should we make the [X] investment?`\n" +
      "• `/ai gaap Should we make the Q4 budget cut?`\n" +
      "• `/ai --private Should we renegotiate the vendor contract?`\n" +
      "Or try `/ai help` for all options.";
    let body = maybeAppendDailyDisclaimer(guidance);
    body = sign(body);
    return { response_type: privacy, text: body };
  }

  const addendum = echo && text ? `\n> _${text}_` : "";
  let body = `${output}${addendum}`;
  body = maybeAppendDailyDisclaimer(body);
  body = sign(body);
  return { response_type: privacy, text: body };
}));

/* -------------------- Fallbacks and global error handlers -------------------- */

console.log("Booting AI’s AI Bot", VERSION);
app.get("/", (_, res) => res.status(200).send(`AI’s AI Bot is alive. ${VERSION}`));

app.use((err, _req, res, _next) => {
  console.error("Unhandled express error", err);
  res.status(200).json({
    response_type: "ephemeral",
    text: "👻 Andy encountered a variance. Please try again."
  });
});

process.on("unhandledRejection", (e) => console.error("unhandledRejection", e));
process.on("uncaughtException", (e) => console.error("uncaughtException", e));

app.listen(PORT, () => console.log(`AI’s AI Bot listening on ${PORT}`));
