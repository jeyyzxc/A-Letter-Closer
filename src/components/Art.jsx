import React, { useId } from "react";
import { tones, wraps, wax } from "../../shared/catalog.mjs";

const gold = "#d49c42",
  paper = "#fff3dc",
  leaf = "#668770",
  cocoa = "#704139",
  pink = "#e89899";
const heart =
  "M50 86C40 76 8 55 10 32C12 10 37 7 50 28C63 7 88 10 90 32C92 55 60 76 50 86Z";
const sparkle = "M50 4Q55 45 92 50Q55 55 50 96Q45 55 8 50Q45 45 50 4";
function Orbit({ n, children }) {
  return Array.from({ length: n }, (_, i) => (
    <g key={i} transform={"rotate(" + (360 * i) / n + " 50 50)"}>
      {children}
    </g>
  ));
}
function Bow({ c }) {
  return (
    <g fill={c}>
      <path d="M45 46Q45 66 26 82L39 79L44 89Q53 65 50 48M54 45Q53 70 75 79L64 80L61 91Q48 70 50 48" />
      <path d="M50 44C22 10 8 14 9 37S17 68 50 49C80 68 92 60 91 37S73 11 50 44" />
      <path
        d="M46 46Q22 32 16 38Q15 53 46 46M55 46Q79 32 85 38Q84 53 55 46"
        fill="#682637"
        opacity=".38"
      />
      <rect x="42" y="35" width="16" height="20" rx="6" />
      <path d="M45 40L53 38" stroke={paper} />
    </g>
  );
}
function Bloom({ type, c }) {
  if (type === "Rose")
    return (
      <g fill={c}>
        <path d="M21 24Q19 13 37 17Q51 2 68 17Q91 15 82 41Q83 70 52 82Q17 78 21 24" />
        <path fill="#fff" opacity=".28" d="M25 24Q61 31 54 67Q44 45 25 43" />
        <path
          d="M26 28Q58 27 57 66M39 19Q69 13 65 34Q42 41 46 25L55 26M79 25Q53 34 50 51M24 46Q45 44 53 73M79 43Q62 44 55 64"
          fill="none"
        />
      </g>
    );
  if (type === "Tulip")
    return (
      <g fill={c}>
        <path d="M21 22Q30 14 41 19L50 7L62 21Q77 16 82 21L79 52Q75 75 49 79Q24 74 21 52Z" />
        <path d="M21 22Q62 36 50 78Q17 65 21 22" fill="#fff" opacity=".27" />
        <path d="M80 21Q59 28 51 50M23 23Q55 35 50 77" fill="none" />
      </g>
    );
  const sun = type === "Sunflower";
  return (
    <g fill={sun ? gold : c}>
      <Orbit n={sun ? 14 : 7}>
        <ellipse cx="50" cy="28" rx={sun ? 8 : 14} ry="22" />
      </Orbit>
      <circle cx="50" cy="50" r="18" fill={sun ? c : gold} />
      <Orbit n={8}>
        <circle cx="50" cy="40" r="1.6" fill={paper} stroke="none" />
      </Orbit>
    </g>
  );
}
function Leaf({ c = leaf }) {
  return (
    <g>
      <path d="M15 83C1 33 54 27 86 12C90 66 68 88 15 83" fill={c} />
      <path d="M10 92L71 32M27 74L31 50M38 62L61 64M48 54L51 33" fill="none" />
    </g>
  );
}
function Illustration({ type, c }) {
  switch (type) {
    case "Heart":
      return (
        <>
          <path d={heart} fill={c} />
          <path
            d="M22 37Q22 22 36 25"
            stroke={paper}
            strokeWidth="5"
            fill="none"
          />
        </>
      );
    case "Leaf":
      return <Leaf />;
    case "Flower":
      return <Bloom type={type} c={c} />;
    case "Rose":
    case "Sunflower":
    case "Tulip":
      return (
        <g>
          <path
            d="M48 44Q60 73 42 96"
            stroke={leaf}
            strokeWidth="4"
            fill="none"
          />
          <path
            d="M49 76Q28 77 18 52Q41 54 49 76M48 85Q77 82 80 61Q62 58 48 85"
            fill={leaf}
          />
          <g transform="translate(9 0) scale(.78)">
            <Bloom type={type} c={c} />
          </g>
        </g>
      );
    case "Bouquet":
      return (
        <>
          <path d="M14 48L42 94L62 92L86 40L51 60Z" fill="#e5bc91" />
          <path d="M26 53L13 15L45 44L83 9L78 51" fill={leaf} />
          {[
            [-1, 17, c],
            [46, 20, pink],
            [24, 0, c],
            [19, 34, gold],
            [47, 40, c],
          ].map(([x, y, color], i) => (
            <g key={i} transform={"translate(" + x + " " + y + ") scale(.49)"}>
              <Bloom type={i % 2 ? "Flower" : "Rose"} c={color} />
            </g>
          ))}
          <g transform="translate(27 51) scale(.5)">
            <Bow c={c} />
          </g>
        </>
      );
    case "Sun":
    case "Sparkler":
    case "Star":
      return (
        <g fill={gold}>
          <Orbit n={12}>
            <path
              d={type === "Sparkler" ? "M50 12V36" : "M50 6V17"}
              stroke={type === "Sparkler" ? c : gold}
              strokeWidth="4"
            />
            <circle cy="7" cx="50" r="2" />
          </Orbit>
          {type === "Sun" ? (
            <circle cx="50" cy="50" r="27" />
          ) : (
            <path
              d={
                type === "Star"
                  ? "M50 14L61 38L86 39L67 56L73 82L50 68L26 82L32 56L14 39L40 38Z"
                  : sparkle
              }
            />
          )}
        </g>
      );
    case "Moon":
      return (
        <>
          <path d="M62 9A42 42 0 1 0 91 70A38 38 0 0 1 62 9" fill={gold} />
          <path d={sparkle} transform="translate(47 10) scale(.46)" fill={c} />
        </>
      );
    case "Rings":
      return (
        <>
          <g fill="none" stroke={gold} strokeWidth="8">
            <circle cx="35" cy="55" r="26" />
            <circle cx="65" cy="55" r="26" />
          </g>
          <path d="M48 18L55 8H74L82 18L65 34Z" fill={paper} />
          <path d="M49 18H80M55 9L65 33L74 9" />
        </>
      );
    case "Locket":
      return (
        <>
          <path
            d="M16 4Q36 51 50 37Q72 42 85 6"
            fill="none"
            stroke={gold}
            strokeWidth="5"
            strokeDasharray="2 6"
          />
          <path d={heart} transform="translate(13 24) scale(.74)" fill={gold} />
          <path d={heart} transform="translate(24 34) scale(.52)" fill={c} />
        </>
      );
    case "Holly":
      return (
        <>
          <g fill={leaf}>
            <path d="M50 64Q31 70 26 57Q22 40 7 44Q18 31 7 10Q25 23 34 10Q32 26 52 22Q37 42 50 64M51 62Q54 32 72 32Q75 38 95 26Q83 48 96 54Q78 53 83 72Q68 65 51 62" />
            <path d="M27 31L50 65L79 43" fill="none" />
          </g>
          <g fill={c}>
            <circle cx="40" cy="69" r="12" />
            <circle cx="61" cy="68" r="12" />
            <circle cx="50" cy="83" r="11" />
          </g>
        </>
      );
    case "Crown":
      return (
        <>
          <path d="M16 77L7 26L32 45L50 14L68 45L94 26L82 78Z" fill={gold} />
          <path d="M16 69H84" strokeWidth="5" stroke={paper} />
          <g fill={c}>
            <circle cx="7" cy="26" r="6" />
            <circle cx="50" cy="14" r="6" />
            <circle cx="93" cy="26" r="6" />
            <path d="M50 37L59 51L50 64L41 51Z" />
          </g>
        </>
      );
    case "Cap":
      return (
        <>
          <path d="M21 42V70Q50 95 79 70V42" fill="#3e4965" />
          <path d="M4 37L50 14L96 37L50 58Z" fill={c} />
          <path d="M50 35L86 43V74" stroke={gold} fill="none" strokeWidth="4" />
          <path d="M80 87L86 65L92 87Z" fill={gold} />
        </>
      );
    case "Bow":
      return <Bow c={c} />;
    case "Butterfly":
      return (
        <>
          <g fill={c}>
            <path d="M50 48C14 -10 -8 20 21 54C-1 86 34 104 50 61C68 100 99 84 79 54C111 11 78 -6 50 48" />
          </g>
          <path d="M39 18Q53 32 50 68Q47 29 61 18" fill="none" />
          <circle cx="26" cy="38" r="8" fill={paper} />
          <circle cx="74" cy="38" r="8" fill={paper} />
        </>
      );
    case "Dove":
      return (
        <>
          <path d="M75 47L99 38L77 35" fill={gold} />
          <path
            d="M9 87L25 57Q8 42 9 14Q51 17 57 45C60 22 86 23 82 46Q65 87 35 72Z"
            fill={paper}
          />
          <path d="M25 57Q57 58 46 44L16 22M14 34L37 48" fill="none" />
          <circle cx="74" cy="38" r="2.5" fill={cocoa} />
        </>
      );
    case "Balloons":
      return (
        <>
          {[
            [-3, 15, pink],
            [39, 13, gold],
            [17, 1, c],
          ].map(([x, y, color], i) => (
            <g key={i} transform={"translate(" + x + " " + y + ")"}>
              <path d={"M32 49L" + (50 - x) + " " + (94 - y)} fill="none" />
              <ellipse cx="32" cy="28" rx="21" ry="26" fill={color} />
              <path
                d="M20 24Q18 18 26 12"
                fill="none"
                stroke={paper}
                strokeWidth="4"
              />
            </g>
          ))}
        </>
      );
    case "Cake":
      return (
        <>
          <path d="M9 88H91" strokeWidth="5" />
          {[34, 50, 66].map((x) => (
            <g key={x} transform={"translate(" + x + " 0)"}>
              <rect x="-3" y="20" width="6" height="23" fill={c} />
              <path d="M0 6Q-10 25 0 18Q10 25 0 6" fill={gold} />
            </g>
          ))}
          <rect x="14" y="40" width="72" height="45" rx="4" fill={c} />
          <path d="M14 63H86" stroke={paper} strokeWidth="7" />
          <path
            d="M13 40Q50 26 87 40V55Q77 64 71 51Q61 61 52 51Q44 67 35 51Q21 62 13 53Z"
            fill={paper}
          />
        </>
      );
    case "Candle":
      return (
        <>
          <rect x="27" y="44" width="46" height="47" rx="7" fill={c} />
          <path d="M50 49V32" strokeWidth="3" />
          <path d="M54 4Q24 36 50 37Q71 37 54 4" fill={gold} />
          <path
            d={heart}
            transform="translate(37 55) scale(.26)"
            fill={paper}
          />
        </>
      );
    case "Chocolates":
      return (
        <>
          <rect x="9" y="16" width="82" height="68" rx="10" fill={c} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (15 + 24 * (i % 3)) +
                " " +
                (24 + 27 * Math.floor(i / 3)) +
                ")"
              }
            >
              <rect
                width="21"
                height="23"
                rx={i % 2 ? 11 : 4}
                fill={i % 2 ? cocoa : "#a56348"}
              />
              <path
                d="M5 7Q10 13 15 7M5 13Q10 19 15 13"
                fill="none"
                stroke={paper}
              />
            </g>
          ))}
        </>
      );
    case "Teddy bear":
      return (
        <g fill="#d59e72">
          <circle cx="26" cy="21" r="13" />
          <circle cx="74" cy="21" r="13" />
          <ellipse cx="50" cy="68" rx="26" ry="25" />
          <ellipse cx="50" cy="36" rx="31" ry="28" />
          <ellipse cx="50" cy="44" rx="15" ry="11" fill={paper} />
          <path d="M45 39L50 44L55 39Z" fill={cocoa} />
          <circle cx="37" cy="32" r="3" fill={cocoa} />
          <circle cx="63" cy="32" r="3" fill={cocoa} />
          <path d={heart} transform="translate(27 48) scale(.46)" fill={c} />
          {[24, 76].map((x) => (
            <g key={x}>
              <circle cx={x} cy="64" r="11" />
              <circle cx={x} cy="84" r="13" />
              <circle cx={x} cy="84" r="7" fill={paper} />
            </g>
          ))}
        </g>
      );
    case "Tea cup":
      return (
        <>
          <path
            d="M67 40Q107 27 86 57L67 67"
            strokeWidth="6"
            stroke={c}
            fill="none"
          />
          <path d="M9 37H74Q74 83 43 83Q12 81 9 37" fill={c} />
          <path d="M8 85H80" strokeWidth="5" />
          <path d="M32 27C44 20 20 15 35 5M50 26Q42 12 54 7" fill="none" />
          <path
            d={heart}
            transform="translate(25 43) scale(.32)"
            fill={paper}
          />
        </>
      );
    case "Book":
      return (
        <>
          <path d="M15 11H81V85H15Z" fill={c} />
          <path d="M24 11V85" stroke={gold} strokeWidth="5" />
          <path d="M81 78H21Q9 84 21 91H81Z" fill={paper} />
          <path
            d={heart}
            transform="translate(33 21) scale(.42)"
            fill={paper}
          />
          <path d="M57 79V96L65 91L72 96V79" fill={gold} />
        </>
      );
    case "Keepsake key":
      return (
        <g transform="rotate(32 50 50)">
          <circle
            cx="50"
            cy="26"
            r="19"
            stroke={gold}
            strokeWidth="9"
            fill="none"
          />
          <path d="M50 44V91M50 71H65M50 85H70" stroke={gold} strokeWidth="8" />
          <path d={heart} transform="translate(37 14) scale(.25)" fill={c} />
        </g>
      );
    case "Music box":
      return (
        <>
          <rect x="13" y="15" width="74" height="45" rx="5" fill={c} />
          <rect x="20" y="20" width="60" height="34" fill={paper} />
          <path d="M48 39V24L62 29" fill="none" strokeWidth="4" />
          <ellipse cx="41" cy="42" rx="7" ry="5" fill={c} />
          <path d="M5 57H95L86 88H14Z" fill={c} />
          <circle cx="50" cy="71" r="6" fill={gold} />
        </>
      );
    case "Gift box":
      return (
        <>
          <rect x="15" y="42" width="70" height="48" rx="4" fill={c} />
          <rect x="10" y="33" width="80" height="16" rx="4" fill={c} />
          <rect x="43" y="33" width="14" height="57" fill={gold} />
          <g transform="translate(17 -1) scale(.66)">
            <Bow c={gold} />
          </g>
        </>
      );
  }
}
export function Art({ type, tone = "Berry" }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="illustration"
      aria-hidden="true"
      stroke="#673c35"
      strokeOpacity=".69"
      strokeWidth="1.75"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
    >
      <Illustration type={type} c={tones[tone]} />
    </svg>
  );
}
export function Envelope({ d }) {
  const id = useId(),
    c = wraps[d.envelope],
    seal = wax[d.seal];
  return (
    <svg viewBox="-10 -8 380 259" className="folds" aria-hidden="true" fill={c}>
      <defs>
        <linearGradient id={id} x2=".35" y2="1">
          <stop stopColor="white" stopOpacity=".26" />
          <stop offset=".62" stopColor="white" stopOpacity=".04" />
          <stop offset="1" stopColor="#471b15" stopOpacity=".13" />
        </linearGradient>
        <radialGradient id={id + "s"} cx=".35" cy=".28" r=".73">
          <stop stopColor="white" stopOpacity=".33" />
          <stop offset=".5" stopColor="#290609" stopOpacity=".03" />
          <stop offset="1" stopColor="#290609" stopOpacity=".43" />
        </radialGradient>
      </defs>
      <rect width="360" height="236" rx="5" />
      <rect width="360" height="236" rx="5" fill={"url(#" + id + ")"} />
      <path
        d="M0 234L166 95Q180 84 194 95L360 234"
        stroke="#632f2845"
        strokeWidth="2"
      />
      <path d="M0 234L166 95Q180 84 194 95L360 234" fill={"url(#" + id + ")"} />
      <g className="flap">
        <path d="M0 3L169 139Q180 148 191 139L360 3Z" />
        <path
          d="M0 3L169 139Q180 148 191 139L360 3Z"
          fill={"url(#" + id + ")"}
        />
      </g>
      {seal && (
        <g className="wax-press" fill={seal} transform="translate(180 133)">
          <path d="M-3-34Q26-36 32-12T23 26Q-5 45-27 23Q-42 2-28-22Q-21-33-3-34" />
          <circle r="34" fill={"url(#" + id + "s)"} />
          <circle r="26" stroke="#4b160f77" strokeWidth="3" />
          <circle r="24" fill={"url(#" + id + "s)"} stroke="#ffe4cc88" />
          <path
            d={heart}
            transform="translate(-16 -15) scale(.32)"
            stroke="#50141788"
            strokeWidth="6"
            fill="#ffeed355"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Cohesive chibi-inspired personal emblems with soft realistic shading, highlights & warm contours.
 */
export function SignMark({ type, className = "sign-mark-svg", labelled = false }) {
  const uid = useId();
  if (!type || type === "None") return null;
  const ink = "#582c39";
  let defs = null;
  let glyph = null;

  switch (type) {
    case "Heart":
      defs = (
        <radialGradient id={uid + "-a"} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffadb9" />
          <stop offset="48%" stopColor="#e3647b" />
          <stop offset="100%" stopColor="#a7354c" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.5" rx="11" ry="2.6" fill="#582c39" opacity="0.12" />
          <path
            d="M24 39.2 C24 39.2 8.2 30.2 8.2 19 C8.2 12.6 13 8.4 18.4 8.4 C21.3 8.4 23.1 9.9 24 11.9 C24.9 9.9 26.7 8.4 29.6 8.4 C35 8.4 39.8 12.6 39.8 19 C39.8 30.2 24 39.2 24 39.2 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M13.2 16.4 C13.5 13.4 15.8 11.7 18.4 11.8"
            stroke="#fff7f9"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.72"
          />
          <circle cx="19.6" cy="22.8" r="1.45" fill={ink} />
          <circle cx="28.4" cy="22.8" r="1.45" fill={ink} />
          <ellipse cx="16.4" cy="25.2" rx="2.2" ry="1.3" fill="#ffccd6" opacity="0.7" />
          <ellipse cx="31.6" cy="25.2" rx="2.2" ry="1.3" fill="#ffccd6" opacity="0.7" />
          <path
            d="M22.2 24.8 Q24 26.7 25.8 24.8"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <path
            d="M37.5 8.5 L38.4 10.6 L40.5 11.5 L38.4 12.4 L37.5 14.5 L36.6 12.4 L34.5 11.5 L36.6 10.6 Z"
            fill="#f5cb6e"
          />
        </>
      );
      break;

    case "Moon":
      defs = (
        <radialGradient id={uid + "-a"} cx="34%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#fff3bd" />
          <stop offset="56%" stopColor="#f4cc6c" />
          <stop offset="100%" stopColor="#cf983d" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="23" cy="41.5" rx="11.5" ry="2.5" fill="#582c39" opacity="0.12" />
          <path
            d="M28.6 8.8 C18.8 9.2 11 16.8 11 25.4 C11 33.6 18 39.6 26.8 39.2 C31.4 39 35.1 37 37.6 33.8 C30.4 34.4 24.2 29.8 23.6 22.8 C23.1 17 25.6 12.1 29.6 9 C29.3 8.9 28.9 8.8 28.6 8.8 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M15.6 19 C16.6 15.6 19.2 13.2 22.4 12.2"
            stroke="#fffdf2"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M16.2 26.6 Q18.2 28.4 20.2 26.6"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <ellipse cx="16.5" cy="29.4" rx="2.1" ry="1.2" fill="#f3988f" opacity="0.58" />
          <path
            d="M34.2 14.2 L35.5 17.2 L38.6 18.4 L35.5 19.6 L34.2 22.6 L32.9 19.6 L29.8 18.4 L32.9 17.2 Z"
            fill="#ffe599"
            stroke={ink}
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
        </>
      );
      break;

    case "Sun":
      defs = (
        <radialGradient id={uid + "-a"} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff2a6" />
          <stop offset="58%" stopColor="#f5be4f" />
          <stop offset="100%" stopColor="#d98732" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="42.2" rx="10" ry="2.2" fill="#582c39" opacity="0.11" />
          <g stroke={ink} strokeWidth="1.4" fill="#f8cc63">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <path
                key={deg}
                transform={`rotate(${deg} 24 23.5)`}
                d="M21.8 11.4 Q24 4.8 26.2 11.4 Z"
              />
            ))}
          </g>
          <circle
            cx="24"
            cy="23.5"
            r="11.6"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
          />
          <path
            d="M17.2 18.2 C18.4 15.8 20.6 14.5 23.2 14.4"
            stroke="#fffdf0"
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.72"
          />
          <circle cx="20.2" cy="23.4" r="1.4" fill={ink} />
          <circle cx="27.8" cy="23.4" r="1.4" fill={ink} />
          <ellipse cx="17.5" cy="25.6" rx="2.1" ry="1.2" fill="#f18b7e" opacity="0.58" />
          <ellipse cx="30.5" cy="25.6" rx="2.1" ry="1.2" fill="#f18b7e" opacity="0.58" />
          <path
            d="M22.2 25.6 Q24 27.5 25.8 25.6"
            stroke={ink}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      );
      break;

    case "Star":
      defs = (
        <radialGradient id={uid + "-a"} cx="38%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff6bd" />
          <stop offset="56%" stopColor="#f5cc62" />
          <stop offset="100%" stopColor="#d19236" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.5" rx="11" ry="2.4" fill="#582c39" opacity="0.11" />
          <path
            d="M24 7.4 C25.2 7.4 27.6 14.6 28.8 16.4 C30.4 17 38.2 17.6 39 18.9 C39.8 20.2 33.8 25.4 33 27 C33 28.8 35.4 36.6 34.2 37.6 C33 38.6 26.2 34.4 24 34.4 C21.8 34.4 15 38.6 13.8 37.6 C12.6 36.6 15 28.8 15 27 C14.2 25.4 8.2 20.2 9 18.9 C9.8 17.6 17.6 17 19.2 16.4 C20.4 14.6 22.8 7.4 24 7.4 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M22.6 13.2 C23.2 11.4 24.4 11.4 25 13.2"
            stroke="#fffdf2"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.75"
          />
          <circle cx="20.4" cy="24.2" r="1.4" fill={ink} />
          <circle cx="27.6" cy="24.2" r="1.4" fill={ink} />
          <ellipse cx="17.8" cy="26.4" rx="2" ry="1.15" fill="#f39287" opacity="0.58" />
          <ellipse cx="30.2" cy="26.4" rx="2" ry="1.15" fill="#f39287" opacity="0.58" />
          <path
            d="M22.4 26.3 Q24 28 25.6 26.3"
            stroke={ink}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </>
      );
      break;

    case "Rose":
      defs = (
        <>
          <radialGradient id={uid + "-a"} cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffb7c2" />
            <stop offset="52%" stopColor="#db5c74" />
            <stop offset="100%" stopColor="#9c2c44" />
          </radialGradient>
          <linearGradient id={uid + "-b"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9bc49a" />
            <stop offset="100%" stopColor="#5d8b65" />
          </linearGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="42" rx="10" ry="2.2" fill="#582c39" opacity="0.11" />
          <path d="M24 27.5 V40.2" stroke="#5e8764" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M23.5 34.4 C17.4 34.6 13.2 31.6 12.6 27.2 C17.6 27.4 21.8 29.8 23.5 34.4 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M24.5 35.8 C30.6 35.8 34.8 32.8 35.4 28.4 C30.4 28.6 26.2 31.2 24.5 35.8 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M24 29.6 C16 29.6 12.2 23.8 13.4 16.8 C15.2 13.4 18.8 12.2 21.4 13.4 C22.8 10 27.6 10 29 13.6 C31.8 12.4 35 14 35.2 17.6 C35.6 24.2 31.4 29.6 24 29.6 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M19.8 19.2 C20.8 15.8 26.2 15.6 27.4 19.2 C28.2 21.8 24.8 24 21.8 22.8 C19.8 21.8 20.6 19.2 22.8 19.2"
            stroke="#fff0f3"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.82"
          />
          <circle cx="17.2" cy="17.2" r="1.4" fill="#fff7f9" opacity="0.72" />
        </>
      );
      break;

    case "Sunflower":
      defs = (
        <>
          <radialGradient id={uid + "-a"} cx="38%" cy="34%" r="68%">
            <stop offset="0%" stopColor="#94604a" />
            <stop offset="65%" stopColor="#6c3e32" />
            <stop offset="100%" stopColor="#4c2821" />
          </radialGradient>
          <linearGradient id={uid + "-b"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe47a" />
            <stop offset="100%" stopColor="#e5a231" />
          </linearGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="42.2" rx="10" ry="2.2" fill="#582c39" opacity="0.11" />
          <g stroke={ink} strokeWidth="1.35" fill={`url(#${uid}-b)`}>
            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
              <ellipse
                key={deg}
                cx="24"
                cy="11.2"
                rx="3.6"
                ry="6.2"
                transform={`rotate(${deg} 24 23.6)`}
              />
            ))}
          </g>
          <circle
            cx="24"
            cy="23.6"
            r="9.4"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
          />
          <circle cx="20.6" cy="23.2" r="1.3" fill="#fff3e0" />
          <circle cx="27.4" cy="23.2" r="1.3" fill="#fff3e0" />
          <ellipse cx="18.4" cy="25.2" rx="1.7" ry="1.05" fill="#f0998b" opacity="0.75" />
          <ellipse cx="29.6" cy="25.2" rx="1.7" ry="1.05" fill="#f0998b" opacity="0.75" />
          <path
            d="M22.4 25.4 Q24 27 25.6 25.4"
            stroke="#fff3e0"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </>
      );
      break;

    case "Butterfly":
      defs = (
        <>
          <radialGradient id={uid + "-a"} cx="32%" cy="28%" r="74%">
            <stop offset="0%" stopColor="#ffd3dc" />
            <stop offset="56%" stopColor="#df89a5" />
            <stop offset="100%" stopColor="#a75675" />
          </radialGradient>
          <radialGradient id={uid + "-b"} cx="40%" cy="35%" r="72%">
            <stop offset="0%" stopColor="#e5d4f6" />
            <stop offset="62%" stopColor="#b492d2" />
            <stop offset="100%" stopColor="#8561a7" />
          </radialGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.5" rx="10.5" ry="2.2" fill="#582c39" opacity="0.11" />
          {/* Lower rounded wings */}
          <path
            d="M23.5 25 C17.2 24.4 10.6 28.4 12.2 34.4 C13.8 39.2 21 38.6 23.6 31.8 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M24.5 25 C30.8 24.4 37.4 28.4 35.8 34.4 C34.2 39.2 27 38.6 24.4 31.8 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Upper plump wings */}
          <path
            d="M23.6 23.8 C18.8 11.4 8.2 10.6 8.2 19.4 C8.2 25.6 15.8 28.2 23.4 26.2 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M24.4 23.8 C29.2 11.4 39.8 10.6 39.8 19.4 C39.8 25.6 32.2 28.2 24.6 26.2 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="14.6" cy="18.6" r="2.1" fill="#fff7f9" opacity="0.72" />
          <circle cx="33.4" cy="18.6" r="2.1" fill="#fff7f9" opacity="0.72" />
          {/* Cute body & curled antennae */}
          <rect
            x="21.8"
            y="16.4"
            width="4.4"
            height="17.8"
            rx="2.2"
            fill="#6c3949"
            stroke={ink}
            strokeWidth="1.4"
          />
          <path
            d="M23 16.4 C21.6 12.6 19.6 10.8 17.8 11.2 M25 16.4 C26.4 12.6 28.4 10.8 30.2 11.2"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
          <circle cx="17.6" cy="11.2" r="1.2" fill={ink} />
          <circle cx="30.4" cy="11.2" r="1.2" fill={ink} />
        </>
      );
      break;

    case "Dove":
      defs = (
        <radialGradient id={uid + "-a"} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#f5ece6" />
          <stop offset="100%" stopColor="#d9c6be" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="23.5" cy="41.4" rx="11.5" ry="2.4" fill="#582c39" opacity="0.11" />
          {/* Little sage olive sprig */}
          <path d="M35.5 19.8 L41.5 17.6" stroke="#628a67" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="39.8" cy="16.2" rx="2.4" ry="1.3" transform="rotate(-28 39.8 16.2)" fill="#89b58d" stroke={ink} strokeWidth="0.9" />
          {/* Golden beak */}
          <path d="M34.2 18.2 L38.8 19.2 L34.6 21.4 Z" fill="#edb750" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Plump chibi dove body */}
          <path
            d="M9.6 32.8 C11.4 27.6 14.4 23.6 18.2 21.8 C19.8 15 24.4 11.6 29.6 12.2 C33.8 12.8 35.8 16.2 35.2 20.6 C34.6 28.4 28.4 36.2 19 36.8 C14.2 37.1 11 35.4 9.6 32.8 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Shaded wing */}
          <path
            d="M24.2 23.8 C20.4 19.2 14.4 15.6 10.6 15.2 C11.2 20.8 14.8 26.8 21.4 28.2 C23.6 28.6 25.4 26.2 24.2 23.8 Z"
            fill="#efe3dc"
            stroke={ink}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="30.6" cy="17.8" r="1.45" fill={ink} />
          <ellipse cx="28.6" cy="20.4" rx="2.1" ry="1.2" fill="#f4a4a8" opacity="0.65" />
        </>
      );
      break;

    case "Coffee":
      defs = (
        <>
          <linearGradient id={uid + "-a"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fffdf9" />
            <stop offset="62%" stopColor="#f3e2d3" />
            <stop offset="100%" stopColor="#d8bcab" />
          </linearGradient>
          <linearGradient id={uid + "-b"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c78a5d" />
            <stop offset="100%" stopColor="#895335" />
          </linearGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="22.5" cy="40.8" rx="12.5" ry="2.7" fill="#582c39" opacity="0.13" />
          {/* Gentle steam wisps */}
          <path
            d="M17.2 14.5 C16.4 12.2 18.8 10.8 18 8.4 M23 13.6 C22.2 11.2 24.6 9.8 23.8 7.4 M28.2 14.8 C27.4 12.6 29.6 11.2 28.8 9"
            stroke="#a2777f"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Mug handle */}
          <path
            d="M33.2 22 H36.4 C39.4 22 41 24 41 26.8 C41 29.6 39.4 31.6 36.4 31.6 H33.2"
            stroke={ink}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M33.2 22 H36.4 C39.2 22 40.6 24 40.6 26.8 C40.6 29.6 39.2 31.6 36.4 31.6 H33.2"
            stroke="#f5e7dc"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Rounded cozy cup */}
          <path
            d="M11 19.6 H34.2 V29.2 C34.2 35.4 29.6 38.8 22.6 38.8 C15.6 38.8 11 35.4 11 29.2 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Rich latte top */}
          <ellipse cx="22.6" cy="19.6" rx="11.6" ry="3.4" fill={`url(#${uid}-b)`} stroke={ink} strokeWidth="1.55" />
          {/* Tiny heart latte art */}
          <path
            d="M22.6 21.1 C22.6 21.1 19.8 19.8 19.8 18.7 C19.8 18 20.5 17.6 21.2 17.9 C21.8 18.1 22.3 18.5 22.6 18.9 C22.9 18.5 23.4 18.1 24 17.9 C24.7 17.6 25.4 18 25.4 18.7 C25.4 19.8 22.6 21.1 22.6 21.1 Z"
            fill="#fff8f0"
          />
          {/* Cute mug face */}
          <circle cx="18.8" cy="28.6" r="1.3" fill={ink} />
          <circle cx="26.4" cy="28.6" r="1.3" fill={ink} />
          <ellipse cx="16.2" cy="30.6" rx="1.9" ry="1.1" fill="#f39fa3" opacity="0.6" />
          <ellipse cx="29" cy="30.6" rx="1.9" ry="1.1" fill="#f39fa3" opacity="0.6" />
          <path d="M21 30.6 Q22.6 32.1 24.2 30.6" stroke={ink} strokeWidth="1.35" strokeLinecap="round" />
        </>
      );
      break;

    case "Cat":
      defs = (
        <radialGradient id={uid + "-a"} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#fff8ee" />
          <stop offset="60%" stopColor="#f5dec6" />
          <stop offset="100%" stopColor="#dab392" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.5" rx="12" ry="2.5" fill="#582c39" opacity="0.11" />
          <path
            d="M10.4 25.6 C10.4 33.8 15.8 39 24 39 C32.2 39 37.6 33.8 37.6 25.6 L36.8 11.4 C36.6 10.2 35.4 9.8 34.4 10.6 L29.4 15.4 C27.8 14.8 26 14.4 24 14.4 C22 14.4 20.2 14.8 18.6 15.4 L13.6 10.6 C12.6 9.8 11.4 10.2 11.2 11.4 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Pink inner ears */}
          <path d="M13.5 14 L17 17.2 L13.2 19 Z" fill="#f4b3bc" />
          <path d="M34.5 14 L31 17.2 L34.8 19 Z" fill="#f4b3bc" />
          {/* Little tabby forehead marks */}
          <path d="M21.8 15.6 V18.4 M24 15.2 V19 M26.2 15.6 V18.4" stroke="#c39270" strokeWidth="1.4" strokeLinecap="round" />
          {/* Cute eyes, blush & kitty mouth */}
          <circle cx="18.6" cy="25.6" r="1.6" fill={ink} />
          <circle cx="29.4" cy="25.6" r="1.6" fill={ink} />
          <circle cx="18.1" cy="25.1" r="0.55" fill="#ffffff" />
          <circle cx="28.9" cy="25.1" r="0.55" fill="#ffffff" />
          <ellipse cx="15.4" cy="28.4" rx="2.3" ry="1.3" fill="#f49ea5" opacity="0.62" />
          <ellipse cx="32.6" cy="28.4" rx="2.3" ry="1.3" fill="#f49ea5" opacity="0.62" />
          <path d="M21.2 28.4 Q22.6 30.2 24 28.4 Q25.4 30.2 26.8 28.4" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
          {/* Whiskers */}
          <path d="M7.6 26.6 L12.4 27.4 M8 30.2 L12.6 29.8 M40.4 26.6 L35.6 27.4 M40 30.2 L35.4 29.8" stroke={ink} strokeWidth="1.25" strokeLinecap="round" />
        </>
      );
      break;

    case "Music":
      defs = (
        <linearGradient id={uid + "-a"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d97a92" />
          <stop offset="55%" stopColor="#9f415a" />
          <stop offset="100%" stopColor="#6c2337" />
        </linearGradient>
      );
      glyph = (
        <>
          <ellipse cx="23.5" cy="41.4" rx="12" ry="2.4" fill="#582c39" opacity="0.11" />
          {/* Glossy beamed notes */}
          <path
            d="M17.8 33.4 V13.8 L35.2 10.2 V29.6"
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17.8 14.2 L35.2 10.6 L35.2 16.4 L17.8 20 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <ellipse
            cx="14.2"
            cy="34.2"
            rx="5.4"
            ry="4.2"
            transform="rotate(-16 14.2 34.2)"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.6"
          />
          <ellipse
            cx="31.6"
            cy="30.2"
            rx="5.4"
            ry="4.2"
            transform="rotate(-16 31.6 30.2)"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.6"
          />
          <circle cx="12.6" cy="32.8" r="1.2" fill="#fff5f7" opacity="0.72" />
          <circle cx="30" cy="28.8" r="1.2" fill="#fff5f7" opacity="0.72" />
          <path
            d="M10.4 14.4 C10.4 14.4 7.4 12.6 7.4 10.8 C7.4 9.7 8.4 9.1 9.3 9.5 C9.9 9.7 10.2 10.1 10.4 10.6 C10.6 10.1 10.9 9.7 11.5 9.5 C12.4 9.1 13.4 9.7 13.4 10.8 C13.4 12.6 10.4 14.4 10.4 14.4 Z"
            fill="#f2a2b0"
            stroke={ink}
            strokeWidth="1"
          />
        </>
      );
      break;

    case "Clover":
      defs = (
        <radialGradient id={uid + "-a"} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#bfe0b7" />
          <stop offset="56%" stopColor="#7db27d" />
          <stop offset="100%" stopColor="#4c8154" />
        </radialGradient>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="42" rx="10" ry="2.2" fill="#582c39" opacity="0.11" />
          <path
            d="M24 25.5 C24.6 32.8 27.6 37.4 32.2 39.4"
            stroke="#4e7d55"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* 4 plump heart-shaped chibi clover leaves */}
          {[0, 90, 180, 270].map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg} 24 22.2)`}
              d="M24 22.2 C24 22.2 16.4 16.4 17.6 11.2 C18.6 7.6 22.4 7.8 24 10.8 C25.6 7.8 29.4 7.6 30.4 11.2 C31.6 16.4 24 22.2 24 22.2 Z"
              fill={`url(#${uid}-a)`}
              stroke={ink}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
          ))}
          <circle cx="24" cy="22.2" r="2.2" fill="#e9f5df" stroke={ink} strokeWidth="1.2" />
          <circle cx="21.4" cy="12.6" r="1.15" fill="#f7fff2" opacity="0.72" />
          <circle cx="33.4" cy="20.4" r="1.15" fill="#f7fff2" opacity="0.65" />
        </>
      );
      break;

    default:
      return null;
  }

  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      role={labelled ? "img" : undefined}
      aria-label={labelled ? `${type} personal mark` : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      {defs && <defs>{defs}</defs>}
      {glyph}
    </svg>
  );
}

/**
 * Convert validated numeric stroke points [[x, y], ...] into smooth quadratic Bezier SVG path.
 */
export function strokeToPath(points) {
  if (!Array.isArray(points) || points.length < 2) return "";
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = +((points[i][0] + points[i + 1][0]) / 2).toFixed(1);
    const midY = +((points[i][1] + points[i + 1][1]) / 2).toFixed(1);
    d += ` Q ${points[i][0]} ${points[i][1]}, ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

export function HandwrittenSignature({
  strokes,
  className = "paper-hand-sign",
  label = "Handwritten signature",
}) {
  if (!Array.isArray(strokes) || strokes.length === 0) return null;
  return (
    <svg
      className={className}
      viewBox="0 0 360 120"
      fill="none"
      role="img"
      aria-label={label}
    >
      {strokes.map((stroke, idx) => (
        <path
          key={idx}
          d={strokeToPath(stroke)}
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

export function CursiveSignature({
  text,
  styleName = "Classic",
  className = "paper-cursive-sign",
}) {
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean || !styleName || styleName === "None") return null;
  const slug = styleName.toLowerCase().replace(/\s+/g, "-");
  return (
    <div
      className={`cursive-sig sig-${slug} ${className}`}
      dir="auto"
      aria-label={`${clean} (${styleName} signature)`}
    >
      <span className="cursive-sig-ink">{clean}</span>
    </div>
  );
}

/**
 * Delicate burgundy-lacquer & 14k gold-nib fountain pen.
 * The nib tip rests precisely at SVG coordinate (2, 122) so rotation pivots directly on the paper contact point.
 */
export function FountainPenArt({ className = "fountain-pen-svg" }) {
  const id = useId();
  return (
    <svg
      className={className}
      viewBox="0 0 124 124"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + "-nib"} x1="0" y1="-4" x2="22" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1daa7" />
          <stop offset="48%" stopColor="#cfa25b" />
          <stop offset="100%" stopColor="#8b622c" />
        </linearGradient>
        <linearGradient id={id + "-grip"} x1="20" y1="-4" x2="40" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5b2837" />
          <stop offset="52%" stopColor="#3c1521" />
          <stop offset="100%" stopColor="#260c14" />
        </linearGradient>
        <linearGradient id={id + "-barrel"} x1="42" y1="-5" x2="42" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8b3c51" />
          <stop offset="30%" stopColor="#652335" />
          <stop offset="70%" stopColor="#461524" />
          <stop offset="100%" stopColor="#2c0b15" />
        </linearGradient>
        <linearGradient id={id + "-gold"} x1="38" y1="-5" x2="38" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5e3b8" />
          <stop offset="48%" stopColor="#cfa35d" />
          <stop offset="100%" stopColor="#8a602a" />
        </linearGradient>
      </defs>

      <g transform="translate(2 122) rotate(-42)">
        {/* Subtle cast paper shadow */}
        <path
          d="M2 2 L24 6.4 L138 9.6 L143 6.8 L24 2.8 Z"
          fill="#4a222d"
          opacity="0.14"
        />

        {/* Slender 14k gold split fountain nib */}
        <path
          d="M0 0 L13.8 -3.9 C17.2 -4.1 20 -3.2 22.5 -2.8 L22.5 2.8 C20 3.2 17.2 4.1 13.8 3.9 Z"
          fill={`url(#${id}-nib)`}
          stroke="#7e5725"
          strokeWidth="0.55"
          strokeLinejoin="round"
        />
        <circle cx="0.9" cy="0" r="0.7" fill="#5e3e1b" />
        <line x1="1.3" y1="0" x2="11" y2="0" stroke="#47222d" strokeWidth="0.6" />
        <circle cx="11.9" cy="0" r="0.9" fill="#47222d" />

        {/* Slim gold nib collar */}
        <rect x="21.4" y="-3.1" width="2.2" height="6.2" rx="0.5" fill={`url(#${id}-gold)`} />

        {/* Tapered grip section */}
        <path
          d="M23.5 -3.1 C29 -3.4 34 -4 39.6 -4.2 L39.6 4.2 C34 4 29 3.4 23.5 3.1 Z"
          fill={`url(#${id}-grip)`}
        />

        {/* Fine brushed-gold center band */}
        <rect x="39.5" y="-4.35" width="3.4" height="8.7" rx="0.6" fill={`url(#${id}-gold)`} />
        <line x1="41.2" y1="-4.3" x2="41.2" y2="4.3" stroke="#7d5626" strokeWidth="0.5" opacity="0.65" />

        {/* Slender tapered burgundy-lacquer barrel */}
        <path
          d="M42.8 -4.3 C76 -4.3 110 -3.7 137.5 -2.9 C141.6 -2.7 144.6 -1.7 144.8 0 C144.6 1.7 141.6 2.7 137.5 2.9 C110 3.7 76 4.3 42.8 4.3 Z"
          fill={`url(#${id}-barrel)`}
        />
        <path
          d="M46 -2.4 C78 -2.4 108 -2 135.5 -1.4"
          stroke="#fff4f0"
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity="0.26"
        />
        <rect x="135" y="-3.1" width="2" height="6.2" rx="0.4" fill={`url(#${id}-gold)`} />
        <path
          d="M140.8 -2.3 C143.6 -1.8 145.1 -1 145.1 0 C145.1 1 143.6 1.8 140.8 2.3 Z"
          fill={`url(#${id}-gold)`}
        />

        {/* Delicate gold pocket clip */}
        <path
          d="M134.8 -3.4 L87.5 -5.1 C85.6 -5.2 84.5 -4.5 84.8 -3.8 C85.2 -3.2 86.4 -3.1 88 -3.4 L134.8 -2.4 Z"
          fill={`url(#${id}-gold)`}
          stroke="#7e5826"
          strokeWidth="0.4"
        />
      </g>
    </svg>
  );
}
