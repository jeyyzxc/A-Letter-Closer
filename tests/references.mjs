// Render the local visual references from the actual build and disposable letters.
import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { account, click, withTestSite } from "./helpers/browser.mjs";

const asset = (path) =>
  readFileSync(new URL("../" + path, import.meta.url)).toString("base64");
const font = (name, weight, style = "normal") =>
  "data:font/woff2;base64," +
  asset(
    "node_modules/@fontsource/" +
      name +
      "/files/" +
      name +
      "-latin-" +
      weight +
      "-" +
      style +
      ".woff2",
  );
const image = (png) => "data:image/png;base64," + png.toString("base64");
const output = new URL("../screenshots/", import.meta.url);
mkdirSync(output, { recursive: true });
const file = (name) => fileURLToPath(new URL(name + ".png", output));
async function shot(p, width, height, path) {
  await p.setViewportSize({ width, height });
  await p.mouse.move(width - 1, 1);
  await p.evaluate(async () => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, (img) => img.decode()));
  });
  return image(await p.screenshot({ path, animations: "disabled" }));
}

const sheetCSS = `
  @font-face{font-family:SerifTitle;src:url(${font("cormorant-garamond", 600)})}
  @font-face{font-family:SerifTitle;src:url(${font("cormorant-garamond", 600, "italic")});font-style:italic}
  @font-face{font-family:Body;src:url(${font("dm-sans", 400)})}
  @font-face{font-family:Script;src:url(${font("caveat", 500)})}
  *{box-sizing:border-box}
  body{margin:0;color:#703d4b;background:#faf0e7;padding:64px 75px;font:24px Body}
  header,footer,.pair,header div,.title{display:flex;align-items:center;justify-content:space-between}
  header {border-bottom:1px solid #d6b5ab;padding-bottom:34px;margin-bottom:48px}
  header div {font:62px SerifTitle;letter-spacing:-2px;gap:20px}
  header img {width:94px}
  header span{font:italic 40px SerifTitle;color:#984c5c}
  .pair{gap:44px;align-items:flex-start}
  .desktop{width:1230px}
  .mobile{width:369px}
  .pair img,article img{width:100%;display:block;box-shadow:0 6px 26px #74331c17;border:1px solid #e1c9be;border-radius:12px}
  .swatches{display:flex;justify-content:space-between;margin:32px 0;text-align:center;gap:18px}
  .swatches div{padding:22px 14px 25px;flex:1;display:grid;gap:6px;border-radius:10px;font-size:19px;border:1px solid #703d4b20}
  .swatches span{font-size:24px}
  .fonts {display:flex;align-items:baseline;gap:58px;font:42px SerifTitle;margin-top:24px}
  .fonts span{font:30px Body}
  .fonts em{font:42px Script}
  .grid article:first-child img{aspect-ratio:1280/900;object-fit:cover}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:56px 42px}
  .title{gap:15px;font:42px SerifTitle;justify-content:flex-start;margin:0 0 18px}
  .title span {color:#914657;font:22px Body;border:1px solid #d1a5a0;border-radius:50%;padding:8px;width:52px;height:52px;display:grid;place-items:center}
  footer {border-top:1px solid #d6b5ab;margin-top:48px;padding-top:30px;font-size:22px}
`;
async function board(p, name, width, label, caption, content) {
  await p.setViewportSize({ width, height: 800 });
  await p.setContent(`<!doctype html><style>${sheetCSS}</style><header>
    <div><img src="data:image/svg+xml;base64,${asset("public/favicon.svg")}"/>A Letter Closer</div>
    <span>For the hearts you love, including your own.</span></header>
    ${content}<footer><span>${label}</span><span>${caption}</span></footer>`);
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await p.screenshot({ path: file("A-Letter-Closer-" + name), fullPage: true });
}
await withTestSite(async (browser, base) => {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const receiver = await browser.newPage({ reducedMotion: "reduce" });
  const canvas = await browser.newPage();
  p.setDefaultTimeout(10000);
  const stages = [];
  const stage = async (title, page = p) =>
    stages.push({ title, src: await shot(page, 1280, 900) });
  await p.goto(base);
  await p.locator("h1").waitFor();
  await shot(p, 1360, 890, file("letter1360"));
  await shot(p, 375, 890, file("letter375"));
  const portrait = await shot(p, 375, 874);
  const landscape = await shot(p, 1360, 752);
  const colors = [
    ["Cream", "#FCF6EE"],
    ["Burgundy", "#703D4B"],
    ["Dusty rose", "#D58891"],
    ["Sage", "#E3E8D9"],
    ["Sky", "#E0E9F2"],
  ];
  await board(
    canvas,
    "Brand-Concept",
    1796,
    "Brand concept",
    "Desktop and mobile",
    `
    <div class="pair"><div class="desktop">
      <img src="${landscape}"/>
      <div class="swatches">${colors.map(([title, hex], i) => `<div style="background:${hex};color:${i === 1 ? "white" : "#47252f"}"><span>${title}</span>${hex}</div>`).join("")}</div>
      <div class="fonts">Cormorant Garamond<span>DM Sans</span><em>Caveat</em></div>
    </div><div class="mobile"><img src="${portrait}"/></div></div>`,
  );
  console.log("Brand reference rendered");
  stages.push({
    title: "Choose who to write to",
    src: await shot(p, 1360, 890),
  });
  await click(p, "Write to someone");
  await p.locator("form").waitFor();
  await stage("Create an account or sign in");
  await account(p, "theo");
  await click(p, "Anniversary");
  await p.getByText("Saved", { exact: true }).waitFor();
  await stage("Choose an occasion");
  await click(p, "Write your letter");
  await p.getByPlaceholder("Recipient name").fill("Amelia");
  await p.getByPlaceholder("Your name").fill("Theo");
  await p
    .locator("textarea")
    .fill(
      "I made coffee this morning and thought of you. I still leave room on the windowsill for your little blue cup.\n\nI can’t wait to see you again.",
    );
  await p.locator("[name=signature]").fill("With love,");
  await p.getByText("Saved", { exact: true }).waitFor();
  await stage("Write a letter");
  await click(p, "Continue");
  await click(p, "Lettering");
  await click(p, "Script");
  await p.getByText("Saved", { exact: true }).waitFor();
  await stage("Personalize the stationery");
  await click(p, "Gifts & media");
  await click(p, "Rose");
  await click(p, "Add gift");
  await p.getByText("Saved", { exact: true }).waitFor();
  await stage("Choose a digital gift");
  await click(p, "Opening style");
  await click(p, "Ribbon Gift");
  await p.getByText("Saved", { exact: true }).waitFor();
  await stage("Choose an opening");
  await click(p, "Preview");
  await p.locator(".delivery").waitFor();
  await stage("Preview before sharing");
  await click(p, "Create shareable link");
  await click(p, "Create link");
  const link = await p.getByLabel("Share link").inputValue();
  await receiver.goto(link);
  await receiver.locator(".open").waitFor();
  await stage("Receive a sealed letter", receiver);
  await click(receiver, "Open letter");
  await receiver.locator("article").waitFor();
  await stage("Open and read", receiver);
  await p.locator(".brand").click();
  await click(p, "Write to myself");
  await click(p, "Write your letter");
  await p
    .locator("textarea")
    .fill(
      "You did the thing that scared you. Take a moment to remember what that felt like.",
    );
  await p.locator("[name=signature]").fill("Proud of you, always.");
  await click(p, "Continue");
  await click(p, "Paper");
  await click(p, "Sage");
  await click(p, "Go to Preview");
  await click(p, "Save privately");
  await p.getByText("Saved privately").waitFor();
  await stage("Keep a private letter");
  await p.locator("nav a").click();
  await p.locator(".item").first().waitFor();
  await stage("Return to My Letters");
  await board(
    canvas,
    "User-Flow",
    2440,
    "User flow",
    "Letters to someone and letters to yourself",
    '<div class="grid">' +
      stages
        .map(
          ({ title, src }, i) =>
            `<article><div class="title"><span>${String(i + 1).padStart(2, "0")}</span>${title}</div><img src="${src}"/></article>`,
        )
        .join("") +
      "</div>",
  );
  console.log("Flow reference rendered");
});
