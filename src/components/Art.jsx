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
