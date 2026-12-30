import React, { useId } from "react";
import { paperColors, tones, wraps, wax } from "../../shared/catalog.mjs";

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
// Shared silhouettes for matching wax impressions and corner ornaments.
const crescent = "M3-15A15.4 15.4 0 1 0 15 7C2 12-9-5 3-15Z";
const butterflyWing =
  "M1-2C5-10 17-17 17-9Q17 0 10 2C17 6 10 16 5 12Q1 9 1 2Z";
const lotusPetal = "M0 10Q-13-1 0-16Q13-1 0 10Z";
const glint = "M0-6Q1-1 6 0Q1 1 0 6Q-1 1-6 0Q-1-1 0-6Z";

function WaxImprint({ d, gleam }) {
  return (
    <g fillRule="evenodd" strokeLinejoin="round">
      <path d={d} transform="translate(.5 1)" stroke="#320c1b99" strokeWidth="2.2" />
      <path d={d} fill="#ffdfba36" stroke="#fff1dba6" strokeWidth="1.1" />
      <path d={d} fill={gleam} />
    </g>
  );
}

function SealRelief({ design = "Heart", gleam }) {
  const shadow = {
    stroke: "#3f0f1475",
    strokeWidth: "2.6",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    fill: "none",
  };
  const ridge = {
    stroke: "#ffedd894",
    strokeWidth: "1.6",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    fill: "none",
  };
  switch (design) {
    case "Crescent":
      return (
        <g>
          <WaxImprint d={crescent} gleam={gleam} />
          <path d={glint} transform="translate(8 -6)" fill="#ffebc9cc" />
          <circle cx="14" cy="-11" r="1.3" fill="#ffeac7b0" />
        </g>
      );
    case "Sunburst":
      return (
        <g strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={i % 2 ? "M0-11V-14" : "M0-11V-17"}
              transform={`rotate(${i * 30})`}
              stroke="#ffebc6bc"
              strokeWidth="2.2"
            />
          ))}
          <WaxImprint d="M0-7.5A7.5 7.5 0 1 0 0 7.5A7.5 7.5 0 1 0 0-7.5Z" gleam={gleam} />
        </g>
      );
    case "Butterfly":
      return (
        <g>
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <WaxImprint d={butterflyWing} gleam={gleam} />
              <path d="M3 1L11-5M3 3L8 7" {...shadow} strokeWidth="1.4" />
              <path d="M0-3Q1-10 5-12" {...ridge} />
            </g>
          ))}
          <ellipse rx="1.7" ry="7.5" fill="#ffe5c1b0" />
        </g>
      );
    case "Lotus":
      return (
        <g>
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <WaxImprint d="M0 10Q-1-5 15-7Q15 11 0 10Z" gleam={gleam} />
              <path d="M0 11Q11 14 17 4" {...ridge} strokeWidth="2" />
            </g>
          ))}
          <WaxImprint d={lotusPetal} gleam={gleam} />
        </g>
      );
    case "Key":
      return (
        <g transform="rotate(42)">
          <WaxImprint
            d="M-2-2A7.5 7.5 0 1 1 2-2V8H7V11H2V14H6V17H-2ZM0-13A3.5 3.5 0 1 0 0-6A3.5 3.5 0 1 0 0-13Z"
            gleam={gleam}
          />
        </g>
      );
    case "Letter":
      return (
        <g>
          <WaxImprint d="M-15-10H15V10H-15Z" gleam={gleam} />
          <path d="M-14-9L0 2L14-9M-14 9L-5-1M14 9L5-1" {...shadow} strokeWidth="1.9" />
          <path d={heart} transform="translate(-5 -4) scale(.1)" stroke="#58172c" strokeWidth="9" fill="#ffe5ca" />
        </g>
      );
    case "Clover":
      return (
        <g transform="rotate(-18)">
          <path d="M0 2Q-4 11 4 17" {...ridge} strokeWidth="2" />
          {[0, 90, 180, 270].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <WaxImprint d="M0-2C-12-9-6-18 0-13C6-18 12-9 0-2Z" gleam={gleam} />
            </g>
          ))}
          <circle r="2" fill="#ffe8c3" />
        </g>
      );
    case "Quill":
      return (
        <g>
          <WaxImprint
            d="M-9 9Q-12 2-5-6L-4-2L-2-9Q4-15 13-14Q14-6 8 1L2 2L6 4Q0 11-9 9Z"
            gleam={gleam}
          />
          <path d="M-14 14L8-9" {...shadow} strokeWidth="2" />
          <path d="M-14 14L-5 5" {...ridge} strokeWidth="2" />
        </g>
      );
    case "Plain":
      return (
        <g>
          <circle r="15" stroke="#42101450" strokeWidth="1.6" fill="none" />
          <circle r="13.8" stroke="#ffedd866" strokeWidth="1" fill="none" />
        </g>
      );
    case "Laurel":
      return (
        <g>
          {[1, -1].map((dir) => (
            <g key={dir} transform={`scale(${dir} 1)`}>
              <path
                d="M-3 14 C-14 11 -17 -3 -9 -14"
                {...shadow}
                strokeWidth="2.1"
              />
              <path
                d="M-3 14 C-14 11 -17 -3 -9 -14"
                {...ridge}
                strokeWidth="1.3"
              />
              {[
                [-12, 7, -36],
                [-14, 0, -18],
                [-13, -7, 4],
                [-9, -12, 24],
              ].map(([x, y, a], idx) => (
                <ellipse
                  key={idx}
                  cx={x}
                  cy={y}
                  rx="2.6"
                  ry="4.8"
                  transform={`rotate(${a} ${x} ${y})`}
                  fill="#ffecd64a"
                  stroke="#46121668"
                  strokeWidth="1.3"
                />
              ))}
            </g>
          ))}
          <circle cx="0" cy="-14.5" r="2.2" fill="#ffecd670" stroke="#46121660" strokeWidth="1" />
        </g>
      );
    case "Crest":
      return (
        <g>
          <path
            d="M-11 -12 H11 V1 C11 9 5 14 0 16 C-5 14 -11 9 -11 1 Z"
            fill="#ffecd630"
            stroke="#42101470"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M-9 -10 H9 V0.5 C9 7.5 4 11.8 0 13.6 C-4 11.8 -9 7.5 -9 0.5 Z"
            {...ridge}
            strokeWidth="1.2"
          />
          <path d="M0 -8 V10 M-6 -2 H6" {...shadow} strokeWidth="2" />
          <path d="M0 -8 V10 M-6 -2 H6" {...ridge} strokeWidth="1.2" />
          <path
            d="M-6 -14.5 L-3 -12 L0 -15.5 L3 -12 L6 -14.5"
            {...ridge}
            strokeWidth="1.5"
          />
        </g>
      );
    case "Rose":
      return (
        <g>
          <circle
            r="12.5"
            fill="#ffecd626"
            stroke="#46121668"
            strokeWidth="2.2"
          />
          <path
            d="M-2 -1 C-2 -4 2 -5 4 -2 C6 2 1 6 -3 4 C-8 2 -9 -5 -4 -9 C2 -13 10 -9 10 -1 C10 7 2 12 -6 9"
            {...shadow}
            strokeWidth="2.4"
          />
          <path
            d="M-2 -1 C-2 -4 2 -5 4 -2 C6 2 1 6 -3 4 C-8 2 -9 -5 -4 -9 C2 -13 10 -9 10 -1 C10 7 2 12 -6 9"
            {...ridge}
            strokeWidth="1.35"
          />
        </g>
      );
    case "Star":
      return (
        <g>
          <path
            d="M0 -16 L3.4 -4.2 L15.2 0 L3.4 4.2 L0 16 L-3.4 4.2 L-15.2 0 L-3.4 -4.2 Z"
            fill="#ffecd64a"
            stroke="#46121670"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M-8 -8 L8 8 M8 -8 L-8 8"
            {...ridge}
            strokeWidth="1.3"
          />
          <circle r="3" fill="#ffedd880" stroke="#46121665" strokeWidth="1.1" />
        </g>
      );
    case "Ribbon":
      return (
        <g>
          <path
            d="M-2 0 C-14 -11 -17 4 -3 3 M2 0 C14 -11 17 4 3 3 M-2 3 L-9 14 M2 3 L9 14"
            {...shadow}
            strokeWidth="2.8"
          />
          <path
            d="M-2 0 C-14 -11 -17 4 -3 3 M2 0 C14 -11 17 4 3 3 M-2 3 L-9 14 M2 3 L9 14"
            {...ridge}
            strokeWidth="1.45"
          />
          <circle r="3.4" fill="#ffedd868" stroke="#46121672" strokeWidth="1.5" />
        </g>
      );
    case "Olive":
      return (
        <g>
          <path d="M-9 13 Q-1 1 10 -12" {...shadow} strokeWidth="2.2" />
          <path d="M-9 13 Q-1 1 10 -12" {...ridge} strokeWidth="1.3" />
          {[
            [-5, 6, -42],
            [2, 5, 38],
            [-3, -2, -46],
            [5, -2, 34],
            [3, -9, -28],
          ].map(([x, y, a], idx) => (
            <ellipse
              key={idx}
              cx={x}
              cy={y}
              rx="2.6"
              ry="5.2"
              transform={`rotate(${a} ${x} ${y})`}
              fill="#ffecd648"
              stroke="#46121666"
              strokeWidth="1.25"
            />
          ))}
        </g>
      );
    case "Heart":
    default:
      return (
        <g transform="translate(-16 -15) scale(.32)" strokeLinejoin="round">
          <path d={heart} transform="translate(1 4)" stroke="#390d1980" strokeWidth="7" />
          <path d={heart} stroke="#ffe9cf88" strokeWidth="3" />
          <path d={heart} fill={gleam} />
        </g>
      );
  }
}

// Use the same pressed wax for the design picker and the finished envelope.
function WaxSeal({ color, design }) {
  const uid = useId();
  const edge =
    "M-8-33C-1-34 5-36 12-33S21-29 26-23S33-14 34-6S36 6 32 14S27 23 19 29S8 34-1 34S-14 35-20 29S-30 22-33 13S-36 1-34-7S-32-18-25-24S-17-32-8-33Z";
  const gleam = `url(#${uid}-light)`;
  return (
    <g fill={color}>
      <defs>
        <linearGradient id={uid + "-light"} x2=".36" y2="1">
          <stop stopColor="#fff0da" stopOpacity=".6" />
          <stop offset=".48" stopColor="#ffd5b8" stopOpacity=".16" />
          <stop offset="1" stopColor="#290713" stopOpacity=".38" />
        </linearGradient>
        <radialGradient id={uid + "-press"} cx=".56" cy=".64" r=".62">
          <stop stopColor="#ffd0aa" stopOpacity=".12" />
          <stop offset=".56" stopColor="#4b0c1e" stopOpacity="0" />
          <stop offset="1" stopColor="#260610" stopOpacity=".52" />
        </radialGradient>
      </defs>
      <path d={edge} transform="translate(0 1.5)" stroke="#38101c88" />
      <path d={edge} />
      <path d={edge} fill={gleam} />
      <path
        d="M-30-8Q-27-27-7-30Q-25-24-30-8M-4-31Q2-34 8-31Q2-32-4-31"
        fill="#fff1d982"
      />
      <circle r="27.6" stroke="#39081780" strokeWidth="1.5" />
      <circle r="27" fill={`url(#${uid}-press)`} />
      <circle r="24" fill="none" stroke="#470b1970" strokeWidth="3.5" />
      <circle r="24" fill="none" stroke={gleam} strokeWidth="2.6" />
      <circle r="23" fill="none" stroke="#ffddbb97" />
      <SealRelief design={design} gleam={gleam} />
    </g>
  );
}

export function WaxSealArt({ color, design = "Heart", className = "wax-seal-swatch" }) {
  return (
    <svg viewBox="-40 -40 80 80" className={className} aria-hidden="true">
      <WaxSeal color={color || wax.Bordeaux} design={design} />
    </svg>
  );
}

const STAMP_PERFS = (() => {
  // Subtle authentic perforated postage stamp silhouette (76 x 88 viewBox)
  const pts = [];
  const x0 = 5,
    x1 = 71,
    y0 = 5,
    y1 = 83,
    r = 2.4;
  pts.push(`M ${x0} ${y0}`);
  for (let x = 11; x <= 65; x += 9) {
    pts.push(`L ${x - r} ${y0} A ${r} ${r} 0 0 0 ${x + r} ${y0}`);
  }
  pts.push(`L ${x1} ${y0}`);
  for (let y = 13; y <= 75; y += 9.5) {
    pts.push(`L ${x1} ${y - r} A ${r} ${r} 0 0 0 ${x1} ${y + r}`);
  }
  pts.push(`L ${x1} ${y1}`);
  for (let x = 65; x >= 11; x -= 9) {
    pts.push(`L ${x + r} ${y1} A ${r} ${r} 0 0 0 ${x - r} ${y1}`);
  }
  pts.push(`L ${x0} ${y1}`);
  for (let y = 75; y >= 13; y -= 9.5) {
    pts.push(`L ${x0} ${y + r} A ${r} ${r} 0 0 0 ${x0} ${y - r}`);
  }
  pts.push("Z");
  return pts.join(" ");
})();

export function PostageStampArt({
  type,
  tone = "Berry",
  className = "postage-stamp-svg",
}) {
  const uid = useId();
  if (!type || type === "None") return null;
  return (
    <svg viewBox="0 0 76 88" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={uid + "-bg"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffdf9" />
          <stop offset="55%" stopColor="#fbf1e9" />
          <stop offset="100%" stopColor="#f1dfd4" />
        </linearGradient>
        <linearGradient id={uid + "-plate"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#e5c8bb" stopOpacity="0.24" />
        </linearGradient>
      </defs>
      {/* Subtle 3D embossed postage paper shadow */}
      <path d={STAMP_PERFS} transform="translate(1.2 2)" fill="#4c232924" />
      {/* Perforated cotton postage stamp body */}
      <path
        d={STAMP_PERFS}
        fill={`url(#${uid}-bg)`}
        stroke="#c7a59e"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Delicate embossed inner plate & fine hairline frame */}
      <rect
        x="11"
        y="11"
        width="54"
        height="66"
        rx="2"
        fill={`url(#${uid}-plate)`}
        stroke="#b8848e"
        strokeWidth="0.9"
        strokeOpacity="0.58"
      />
      <rect
        x="13.5"
        y="13.5"
        width="49"
        height="61"
        rx="1"
        fill="none"
        stroke="#fffdfa"
        strokeWidth="0.9"
        strokeOpacity="0.85"
      />
      {/* Refined inner motif scaled crisply with Step 1's cohesive contour */}
      <g
        transform="translate(16 20) scale(0.44)"
        stroke="#582c39"
        strokeOpacity="0.84"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      >
        <Illustration type={type} c={tones[tone]} />
      </g>
      {/* Subtle vintage postal rule at bottom of stamp */}
      <line
        x1="21"
        y1="69.5"
        x2="55"
        y2="69.5"
        stroke="#9b6e78"
        strokeWidth="0.85"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StickerArt({ type, tone = "Berry", className = "sticker-art-svg" }) {
  const uid = useId();
  if (!type || type === "None") return null;
  return (
    <svg viewBox="0 0 112 112" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={uid + "-sheen"} cx="32%" cy="24%" r="72%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="65%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#4c1f29" stopOpacity="0.12" />
        </radialGradient>
        <filter id={uid + "-die"} x="-14%" y="-14%" width="128%" height="132%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="thick" />
          <feFlood floodColor="#fffdf9" result="paper" />
          <feComposite in="paper" in2="thick" operator="in" result="cut" />
          <feDropShadow
            dx="0"
            dy="2.2"
            stdDeviation="2.1"
            floodColor="#4d242c"
            floodOpacity="0.22"
          />
          <feMerge>
            <feMergeNode in="cut" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${uid}-die)`} transform="translate(6 6)">
        <g
          stroke="#582c39"
          strokeOpacity="0.84"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        >
          <Illustration type={type} c={tones[tone]} />
        </g>
        <circle cx="50" cy="50" r="46" fill={`url(#${uid}-sheen)`} opacity="0.22" pointerEvents="none" />
      </g>
    </svg>
  );
}

export function CornerArt({ type, className = "corner-art-svg" }) {
  const uid = useId();
  const ink = "#582c39";
  const sage = "#60816a";
  const rose = "#b85566";
  const gilt = "#c49446";
  if (!type || type === "None") return null;
  const goldLeaf = `url(#${uid}-g)`;
  const petal = `url(#${uid}-r)`;
  const foliage = `url(#${uid}-l)`;

  return (
    <svg
      viewBox="0 0 60 60"
      className={className}
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={uid + "-g"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e5be6d" />
          <stop offset="100%" stopColor="#b07c31" />
        </linearGradient>
        <linearGradient id={uid + "-r"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e58c99" />
          <stop offset="100%" stopColor="#9f3f52" />
        </linearGradient>
        <linearGradient id={uid + "-l"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#85a68c" />
          <stop offset="100%" stopColor="#4c6e58" />
        </linearGradient>
      </defs>
      {type === "Sprigs" && (
        <g>
          <path d="M8 8 C12 24 14 38 9 52 M8 8 C24 12 38 14 52 9" stroke={sage} strokeWidth="1.7" />
          <path d="M10 18 Q20 18 22 25 Q13 26 10 18 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="1.05" />
          <path d="M18 10 Q18 20 25 22 Q26 13 18 10 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="1.05" />
          <path d="M11 33 Q19 31 20 38 Q13 40 11 33 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="1" />
          <path d="M33 11 Q31 19 38 20 Q40 13 33 11 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="1" />
          <circle cx="9" cy="9" r="2.6" fill={`url(#${uid}-r)`} stroke={ink} strokeWidth="0.9" />
        </g>
      )}
      {type === "Laurel" && (
        <g>
          <path d="M8 50 C8 25 24 9 50 8" stroke={gilt} strokeWidth="1.65" />
          {[
            [11, 39, -62],
            [14, 29, -46],
            [20, 20, -28],
            [29, 14, -14],
            [39, 11, 4],
          ].map(([x, y, a], i) => (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx="3"
              ry="6.2"
              transform={`rotate(${a} ${x} ${y})`}
              fill={`url(#${uid}-l)`}
              stroke={ink}
              strokeWidth="0.95"
            />
          ))}
          <circle cx="10.5" cy="10.5" r="2.8" fill={`url(#${uid}-g)`} stroke={ink} strokeWidth="0.9" />
        </g>
      )}
      {type === "Scroll" && (
        <g stroke={gilt} strokeWidth="1.6">
          <path d="M8 50 V14 C8 10 10 8 14 8 H50" stroke={ink} strokeOpacity="0.62" />
          <path d="M14 38 C14 23 23 14 38 14" stroke={`url(#${uid}-g)`} strokeWidth="1.8" />
          <path d="M14 24 C20 24 24 20 24 14" stroke={ink} strokeOpacity="0.52" strokeWidth="1.25" />
          <path d="M14 38 C14 43 18 45 20 42 C22 39 19 36 16 37" stroke={`url(#${uid}-g)`} strokeWidth="1.4" />
          <path d="M38 14 C43 14 45 18 42 20 C39 22 36 19 37 16" stroke={`url(#${uid}-g)`} strokeWidth="1.4" />
          <circle cx="13" cy="13" r="2.2" fill={`url(#${uid}-g)`} stroke="none" />
        </g>
      )}
      {type === "Bracket" && (
        <g>
          <path d="M7 48 V7 H48" stroke={ink} strokeOpacity="0.72" strokeWidth="1.8" />
          <path d="M13 38 V13 H38" stroke={gilt} strokeWidth="1.2" />
          <rect x="7" y="7" width="6" height="6" fill={`url(#${uid}-g)`} stroke={ink} strokeWidth="0.9" />
        </g>
      )}
      {type === "Fans" && (
        <g stroke={ink} strokeOpacity="0.68" strokeWidth="1.25">
          {[0, 18, 36, 54, 72, 90].map((n) => (
            <path
              key={n}
              transform={`rotate(${n} 8 8)`}
              d="M8 8 Q28 7 44 11 Q26 16 8 8"
              fill={`url(#${uid}-g)`}
              fillOpacity={n % 36 === 0 ? "0.28" : "0.14"}
            />
          ))}
          <circle cx="9.5" cy="9.5" r="3.4" fill={`url(#${uid}-g)`} stroke={ink} strokeWidth="1.1" />
        </g>
      )}
      {type === "Hearts" && (
        <g>
          <path d="M9 46 V14 C9 10 10 9 14 9 H46" stroke={rose} strokeOpacity="0.55" strokeWidth="1.3" />
          <path
            d="M21 31 C21 31 10 24.5 10 17 C10 12.8 13.4 10.5 16.8 10.5 C19 10.5 20.3 11.7 21 13.2 C21.7 11.7 23 10.5 25.2 10.5 C28.6 10.5 32 12.8 32 17 C32 24.5 21 31 21 31 Z"
            fill={`url(#${uid}-r)`}
            stroke={ink}
            strokeWidth="1.25"
          />
          <path d="M14.2 15.8 C14.5 14 15.9 13 17.4 13.1" stroke="#fff8fa" strokeWidth="1.35" opacity="0.72" />
        </g>
      )}
      {type === "Diamonds" && (
        <g>
          <path d="M7 48 V7 H48" stroke={ink} strokeOpacity="0.65" strokeWidth="1.5" />
          <path d="M7 7 L24 12 L19 19 L12 24 Z" fill={`url(#${uid}-g)`} stroke={ink} strokeWidth="1.15" />
          <path d="M26 26 L33 19 L40 26 L33 33 Z" fill={`url(#${uid}-g)`} fillOpacity="0.32" stroke={ink} strokeWidth="1.15" />
        </g>
      )}
      {type === "Stars" && (
        <g>
          <path
            d="M20 7 L23.4 16.6 L33 20 L23.4 23.4 L20 33 L16.6 23.4 L7 20 L16.6 16.6 Z"
            fill={`url(#${uid}-g)`}
            stroke={ink}
            strokeWidth="1.15"
          />
          <path
            d="M42 11 L43.5 15 L47.5 16.5 L43.5 18 L42 22 L40.5 18 L36.5 16.5 L40.5 15 Z"
            fill={`url(#${uid}-g)`}
            stroke={ink}
            strokeWidth="0.9"
          />
          <path
            d="M16.5 36.5 L18 40.5 L22 42 L18 43.5 L16.5 47.5 L15 43.5 L11 42 L15 40.5 Z"
            fill={`url(#${uid}-g)`}
            stroke={ink}
            strokeWidth="0.9"
          />
        </g>
      )}
      {type === "Bows" && (
        <g transform="rotate(-45 21 21)">
          <path
            d="M21 20 C11 10 6 14 7 21 C8 27 14 27 21 22 C28 27 34 27 35 21 C36 14 31 10 21 20 Z"
            fill={`url(#${uid}-r)`}
            stroke={ink}
            strokeWidth="1.25"
          />
          <path d="M19 22 L12 34 M23 22 L30 34" stroke={rose} strokeWidth="2.4" />
          <circle cx="21" cy="21" r="3.4" fill="#fff6f2" stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {type === "Blooms" && (
        <g>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse
              key={a}
              cx="21"
              cy="12.5"
              rx="4.4"
              ry="7.5"
              transform={`rotate(${a} 21 21)`}
              fill={`url(#${uid}-r)`}
              stroke={ink}
              strokeWidth="1.05"
            />
          ))}
          <circle cx="21" cy="21" r="5" fill={`url(#${uid}-g)`} stroke={ink} strokeWidth="1.1" />
          <path d="M32 13 Q41 11 45 16 Q38 19 32 13 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="0.95" />
          <path d="M13 32 Q11 41 16 45 Q19 38 13 32 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="0.95" />
        </g>
      )}
      {type === "Acorn" && (
        <g>
          <path d="M8 46 C9 25 25 9 46 8" stroke="#855a3b" strokeWidth="1.5" />
          <path
            d="M14 24 C14 17 20 13 26 16 C29 22 25 28 19 29 C16 29 14 27 14 24 Z"
            fill="#c78a53"
            stroke={ink}
            strokeWidth="1.15"
          />
          <path
            d="M15 17 C18 12 24 12 27 16 L24 19 C21 17 18 17 15 17 Z"
            fill="#7b4d32"
            stroke={ink}
            strokeWidth="1.1"
          />
          <path d="M29 12 Q37 9 42 14 Q35 18 29 12 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="0.95" />
          <path d="M12 29 Q9 37 14 42 Q18 35 12 29 Z" fill={`url(#${uid}-l)`} stroke={ink} strokeWidth="0.95" />
          <circle cx="32" cy="21" r="2.3" fill={`url(#${uid}-r)`} stroke={ink} strokeWidth="0.85" />
        </g>
      )}
      {type === "Wisteria" && (
        <g>
          <path d="M6 34Q5 6 34 7L52 8M18 14Q15 26 20 47M34 8L34 26" stroke={sage} strokeWidth="2" />
          <path d="M6 25Q19 35 6 43Q2 36 6 25M19 12Q26 1 37 6Q31 14 19 12M36 8Q50 6 53 16Q44 17 36 8"
            fill={foliage} stroke={ink} strokeWidth="1" />
          {["translate(17 17)", "translate(34 12) scale(.72)"].map((position) => (
            <g key={position} transform={position} stroke="#593d6b" strokeWidth="1">
              <path d="M2 22Q-3 30 3 35Q9 29 2 22" fill="#c8a2d7" />
              {[2, 1, 0].map((i) => (
                <path
                  key={i}
                  transform={`translate(${i} ${i * 7}) scale(${1 - i * 0.12})`}
                  d="M0 0Q-12 2-7 12Q-1 11 0 5Q1 11 7 12Q12 2 0 0Z"
                  fill={["#9270b2", "#aa86c6", "#be99d2"][i]}
                />
              ))}
            </g>
          ))}
        </g>
      )}
      {type === "Crescent" && (
        <g>
          <path d="M10 48A39 39 0 0 1 48 10" stroke="#596286" strokeDasharray="1 5" strokeWidth="2.4" />
          <path d={crescent} transform="translate(23 23) rotate(35)" fill={goldLeaf} stroke={ink} strokeWidth="1.3" />
          <path d={glint} transform="translate(32 26)" fill="#58668b" />
          <path d={glint} transform="translate(47 10)" fill={goldLeaf} stroke={ink} strokeWidth=".9" />
          <path d={glint} transform="translate(10 47)" fill={goldLeaf} stroke={ink} strokeWidth=".9" />
        </g>
      )}
      {type === "Lace" && (
        <g stroke="#a24d60" strokeWidth="1.65">
          <path d="M7 50a7 7 0 0 0 0-14a7 7 0 0 0 0-14Q23 25 22 7a7 7 0 0 0 14 0a7 7 0 0 0 14 0H7Z"
            fill="#df98a335" />
          <path d="M7 52V7H52" stroke={gilt} />
          <path d="M8 8Q23 10 17 17Q10 23 8 8Z" fill={petal} />
          {[29, 43].map((n) => (
            <g key={n} fill={rose} stroke="none">
              <circle cx="9" cy={n} r="2.1" />
              <circle cx={n} cy="9" r="2.1" />
              <circle cx="18" cy={n} r="1.65" />
              <circle cx={n} cy="18" r="1.65" />
            </g>
          ))}
        </g>
      )}
      {type === "Deco" && (
        <g stroke="#996721" strokeWidth="1.8" strokeLinejoin="miter">
          <path d="M7 52V16H16V7H52M12 45V21H21V12H45" />
          <path d="M6 6L32 13L21 21L13 32Z" fill="#37756e" />
          <path d="M7 7L21 21M27 17L18 12L12 18L17 27" stroke="#f2d489" />
          <path d="M7 52L17 35M52 7L35 17" stroke="#37756e" />
        </g>
      )}
      {type === "Butterfly" && (
        <g>
          <path d="M9 51Q24 49 20 35M51 9Q49 24 35 20" stroke={gilt} strokeDasharray="1 5" strokeWidth="2.4" />
          <g transform="translate(23 23) rotate(-45)" stroke="#464366" strokeWidth="1.35">
            {[-1, 1].map((side) => (
              <g key={side} transform={`scale(${side} 1)`}>
                <path d={butterflyWing} fill="#8da4d3" />
                <path d="M2 1Q10 0 15-9M3 2L9 9M0-3Q-1-12 5-15" />
                <circle cx="10" cy="-5" r="2.5" fill="#fff2d7" stroke="none" />
                <circle cx="8" cy="6" r="2.5" fill={goldLeaf} stroke="none" />
              </g>
            ))}
            <ellipse rx="1.6" ry="7.5" fill={ink} />
          </g>
        </g>
      )}
      {type === "Berries" && (
        <g stroke={ink} strokeWidth="1.2">
          <path d="M9 49Q7 9 49 9M13 13L20 20" stroke={sage} strokeWidth="2" />
          <path d="M11 37Q2 40 9 53Q19 46 11 37M37 11Q40 2 53 9Q46 19 37 11M25 13Q13 0 6 8Q11 18 25 13" fill={foliage} />
          {[[14, 22], [25, 16], [24, 28]].map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <circle r="6.4" fill={petal} />
              <circle cx="-2" cy="-2" r="1.7" fill="#ffdacb" stroke="none" />
            </g>
          ))}
        </g>
      )}
      {type === "Shell" && (
        <g>
          <path d="M10 51C3 39 19 37 15 48M51 10C39 3 37 19 48 15" stroke="#468988" strokeWidth="2" />
          <g transform="translate(23 23) rotate(-45)" stroke="#995942" strokeWidth="1.4">
            <path d="M-5 12L-18 0Q-22-6-15-8Q-14-14-8-13Q0-21 8-13Q14-14 15-8Q22-6 18 0L5 12Z" fill="#efb493" />
            <path d="M-15-8L-3 10L-8-13M15-8L3 10L8-13M0-15V9" />
            <circle cy="11" r="4" fill="#fff5da" />
          </g>
        </g>
      )}
      {type === "Lotus" && (
        <g stroke={ink} strokeWidth="1.3">
          <path d="M8 50Q26 43 29 29Q43 26 50 8" stroke={gilt} strokeWidth="1.9" />
          <g transform="translate(22 22) rotate(-45)">
            {[-70, 70, -38, 38, 0].map((angle) => (
              <path key={angle} d={lotusPetal} transform={`rotate(${angle} 0 10)`}
                fill={Math.abs(angle) > 50 ? foliage : petal} />
            ))}
            <circle cy="10" r="3.3" fill={goldLeaf} />
          </g>
        </g>
      )}
    </svg>
  );
}

export function Art({ type, tone = "Berry" }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="illustration"
      aria-hidden="true"
      stroke="#582c39"
      strokeOpacity=".78"
      strokeWidth="1.85"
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
    paper = wraps[d.envelope] || wraps.Ivory,
    liner = paperColors[d.paper] || paperColors.Cream,
    seal = wax[d.seal],
    sealDesign = d.sealDesign || "Heart";
  const pocket = "M0 236L162 102Q180 87 198 102L360 236Z";
  const flap = "M0 7Q0 0 7 0H353Q360 0 360 7L196 140Q180 153 164 140Z";
  const grain = `url(#${id}-grain)`;
  return (
    <svg viewBox="-10 -8 380 259" className="folds" aria-hidden="true" fill={paper}>
      <defs>
        <clipPath id={id + "-body"}>
          <rect width="360" height="236" rx="6" />
        </clipPath>
        <pattern id={id + "-grain"} width="150" height="150" patternUnits="userSpaceOnUse">
          <image href="/grain.svg" width="150" height="150" opacity=".16" />
        </pattern>
        <linearGradient id={id + "-sides"} x2=".96" y2=".34">
          <stop stopColor="#fff8ed" stopOpacity=".2" />
          <stop offset=".38" stopColor="#3b2030" stopOpacity=".05" />
          <stop offset=".73" stopColor="#321c2d" stopOpacity=".16" />
          <stop offset="1" stopColor="#392333" stopOpacity=".05" />
        </linearGradient>
        <linearGradient id={id + "-pocket"} x2=".14" y2="1">
          <stop stopColor="#fff8e9" stopOpacity=".28" />
          <stop offset=".72" stopColor="#fff8e9" stopOpacity=".04" />
          <stop offset="1" stopColor="#382433" stopOpacity=".09" />
        </linearGradient>
        <linearGradient id={id + "-flap"} x2=".32" y2="1">
          <stop stopColor="#fffaf0" stopOpacity=".31" />
          <stop offset=".6" stopColor="#fffaf0" stopOpacity=".09" />
          <stop offset="1" stopColor="#42283a" stopOpacity=".08" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}-body)`}>
        <rect width="360" height="236" />
        {/* Inset the liner inside the closed flap so only lifting it reveals the paper. */}
        <path className="envelope-liner" d="M16 9H344L191 128Q180 137 169 128Z" fill={liner} />
        <rect width="360" height="236" fill={`url(#${id}-sides)`} />
        <g className="envelope-pocket">
          <path d={pocket} />
          <path d={pocket} fill={`url(#${id}-pocket)`} stroke="#fff6e92e" />
        </g>
        <rect width="360" height="236" fill={grain} />
      </g>
      <g className="flap">
        <path d={flap} />
        <path d={flap} fill={`url(#${id}-flap)`} />
        <path d={flap} fill={grain} />
        <path d="M1 7L164 139Q180 152 196 139L359 7" fill="none" stroke="#fff7e93a" />
      </g>
      {seal && (
        <g
          className="wax-press"
          data-seal-design={sealDesign}
          transform="translate(180 133)"
        >
          <WaxSeal color={seal} design={sealDesign} />
        </g>
      )}
    </svg>
  );
}

function envelopeHexLuminance(hex) {
  const clean = (hex || "#efd7b6").replace("#", "");
  if (clean.length !== 6) return 0.7;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Addressed front face of the sealed envelope (revealed when rotating 180° in 3D).
 */
export function EnvelopeAddressFace({ d }) {
  const paper = wraps[d.envelope] || wraps.Ivory;
  const isDark = envelopeHexLuminance(paper) < 0.18;
  const recipient =
    d.kind === "self"
      ? "For Myself"
      : (d.to || "").trim()
        ? `For ${(d.to || "").trim()}`
        : "A personal letter";
  const sender = (d.sender || "").trim();
  const hasStamp = Boolean(d.stamp && d.stamp !== "None");
  const hasMark = Boolean(d.signMark && d.signMark !== "None");
  const fontClass = (d.font || "Serif").replace(/\s+/g, "-");

  return (
    <div
      className={`env-address-sheet ${isDark ? "is-dark" : "is-light"}`}
      style={{ "--env-paper": paper }}
      aria-hidden="true"
    >
      <span className="env-address-grain" />
      <span className="env-address-frame" />

      <div className="env-address-top">
        <div className="env-address-return">
          {sender ? (
            <>
              <span className="env-address-micro">From</span>
              <span className="env-address-sender">{sender}</span>
            </>
          ) : (
            <span className="env-address-micro is-quiet">A Letter Closer</span>
          )}
        </div>

        {hasStamp && (
          <div className="env-address-postage">
            <svg
              className="env-postmark-waves"
              viewBox="0 0 64 38"
              fill="none"
            >
              <circle
                cx="19"
                cy="19"
                r="13.5"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 1.8"
                opacity="0.58"
              />
              <circle
                cx="19"
                cy="19"
                r="9.5"
                stroke="currentColor"
                strokeWidth="0.8"
                opacity="0.45"
              />
              <path
                d="M31 11.5 C37 9.2 43 13.8 49 11.5 C54 9.8 58 11.2 62 12.2"
                stroke="currentColor"
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.5"
              />
              <path
                d="M31 19 C37 16.7 43 21.3 49 19 C54 17.3 58 18.7 62 19.7"
                stroke="currentColor"
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.5"
              />
              <path
                d="M31 26.5 C37 24.2 43 28.8 49 26.5 C54 24.8 58 26.2 62 27.2"
                stroke="currentColor"
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.5"
              />
            </svg>
            <PostageStampArt type={d.stamp} className="env-address-stamp" />
          </div>
        )}
      </div>

      <div className="env-address-center">
        <span className={`env-address-to ${fontClass}`}>{recipient}</span>
        <span className="env-address-rule" />
        <span className="env-address-rule is-short" />
      </div>

      <div className="env-address-foot">
        {hasMark && <SignMark type={d.signMark} className="env-address-mark" />}
        <span className="env-address-postscript">Sealed by hand</span>
      </div>
    </div>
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

    case "Dog":
      defs = (
        <>
          <radialGradient id={uid + "-a"} cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#fff9f0" />
            <stop offset="60%" stopColor="#f3dec6" />
            <stop offset="100%" stopColor="#d7b18e" />
          </radialGradient>
          <linearGradient id={uid + "-b"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c9936a" />
            <stop offset="100%" stopColor="#8d5c3f" />
          </linearGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.6" rx="12" ry="2.4" fill="#582c39" opacity="0.11" />
          {/* Soft floppy caramel ears */}
          <path
            d="M13.6 15.8 C8.8 16.4 6.6 22.8 8.2 29.4 C9.2 33 12.6 33.4 14.2 30.2 C15.2 28 15 21 15 17.6 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M34.4 15.8 C39.2 16.4 41.4 22.8 39.8 29.4 C38.8 33 35.4 33.4 33.8 30.2 C32.8 28 33 21 33 17.6 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Plump cream chibi puppy head */}
          <path
            d="M12.2 25.4 C12.2 17.2 17.2 12.6 24 12.6 C30.8 12.6 35.8 17.2 35.8 25.4 C35.8 33.6 30.8 38.6 24 38.6 C17.2 38.6 12.2 33.6 12.2 25.4 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
          />
          {/* Cute caramel eye patch */}
          <ellipse cx="18.6" cy="23.4" rx="4.4" ry="4.2" fill="#d9a882" opacity="0.48" />
          {/* Soft cream muzzle */}
          <ellipse cx="24" cy="29.6" rx="6.4" ry="4.6" fill="#fffaf3" />
          {/* Shiny puppy eyes */}
          <circle cx="18.6" cy="23.6" r="1.65" fill={ink} />
          <circle cx="29.4" cy="23.6" r="1.65" fill={ink} />
          <circle cx="18.1" cy="23.1" r="0.55" fill="#ffffff" />
          <circle cx="28.9" cy="23.1" r="0.55" fill="#ffffff" />
          {/* Rosy cheeks */}
          <ellipse cx="15.4" cy="27.4" rx="2.1" ry="1.2" fill="#f39ea5" opacity="0.6" />
          <ellipse cx="32.6" cy="27.4" rx="2.1" ry="1.2" fill="#f39ea5" opacity="0.6" />
          {/* Glossy puppy nose & sweet smile */}
          <ellipse cx="24" cy="27.2" rx="2.3" ry="1.65" fill="#5e323c" />
          <circle cx="23.3" cy="26.7" r="0.5" fill="#ffffff" opacity="0.7" />
          <path d="M24 28.8 V30.4 M21.4 30.4 Q22.7 32.1 24 30.4 Q25.3 32.1 26.6 30.4" stroke={ink} strokeWidth="1.35" strokeLinecap="round" />
          <path d="M22.8 31.3 C22.8 33.2 25.2 33.2 25.2 31.3 Z" fill="#ee8d98" />
        </>
      );
      break;

    case "Bouquet":
      defs = (
        <>
          <linearGradient id={uid + "-a"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5e1c9" />
            <stop offset="65%" stopColor="#dfb996" />
            <stop offset="100%" stopColor="#be906b" />
          </linearGradient>
          <radialGradient id={uid + "-b"} cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffb8c4" />
            <stop offset="60%" stopColor="#dc6178" />
            <stop offset="100%" stopColor="#9f3047" />
          </radialGradient>
          <radialGradient id={uid + "-c"} cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff0a8" />
            <stop offset="62%" stopColor="#f0bd52" />
            <stop offset="100%" stopColor="#c78a2d" />
          </radialGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="42.2" rx="9.5" ry="2.1" fill="#582c39" opacity="0.11" />
          {/* Soft sage foliage behind blooms */}
          <path
            d="M15.4 23.6 C10.4 20.6 9.6 15.2 12.6 12.4 C15.8 14.4 17.6 18.8 17.4 23.2 Z"
            fill="#8ab68b"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d="M32.6 23.6 C37.6 20.6 38.4 15.2 35.4 12.4 C32.2 14.4 30.4 18.8 30.6 23.2 Z"
            fill="#8ab68b"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d="M24 19.6 C21.2 14.2 21.8 9.2 24 7.2 C26.2 9.2 26.8 14.2 24 19.6 Z"
            fill="#79a87c"
            stroke={ink}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Three plump chibi blooms */}
          <circle cx="17.2" cy="18.6" r="5.3" fill={`url(#${uid}-c)`} stroke={ink} strokeWidth="1.5" />
          <circle cx="17.2" cy="18.6" r="1.8" fill="#8b5538" />
          <circle cx="30.8" cy="18.6" r="5.3" fill="#f3c6d6" stroke={ink} strokeWidth="1.5" />
          <path d="M29 18.2 C29.8 16.4 32.2 16.4 32.6 18.4" stroke="#fff7fa" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="24" cy="15.2" r="6" fill={`url(#${uid}-b)`} stroke={ink} strokeWidth="1.55" />
          <path d="M21.6 14.8 C22.2 12.8 25.6 12.8 26.2 15 C26.6 16.6 24.4 17.8 22.8 17" stroke="#fff0f3" strokeWidth="1.35" strokeLinecap="round" opacity="0.85" />
          {/* Wrapped warm parchment bouquet cone */}
          <path
            d="M12.6 22.4 L24 40.4 L35.4 22.4 L28.4 25.2 L24 22.4 L19.6 25.2 Z"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M16.2 24.4 L24 37.8" stroke="#fff7ee" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
          {/* Dainty rose ribbon bow */}
          <path
            d="M24 31.8 C20.8 29.6 18.6 30.8 19.4 33 C20 34.4 22.4 33.8 24 32.4 C25.6 33.8 28 34.4 28.6 33 C29.4 30.8 27.2 29.6 24 31.8 Z"
            fill="#c95b73"
            stroke={ink}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="32.2" r="1.4" fill="#a73c54" stroke={ink} strokeWidth="1" />
        </>
      );
      break;

    case "Chocolate":
      defs = (
        <>
          <linearGradient id={uid + "-a"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#945b47" />
            <stop offset="52%" stopColor="#6c3c2e" />
            <stop offset="100%" stopColor="#48241c" />
          </linearGradient>
          <linearGradient id={uid + "-b"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f9ebd7" />
            <stop offset="55%" stopColor="#e5c7a7" />
            <stop offset="100%" stopColor="#c99f7d" />
          </linearGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.8" rx="11.5" ry="2.4" fill="#582c39" opacity="0.12" />
          {/* Glossy beveled chocolate bar */}
          <rect
            x="12.4"
            y="8.4"
            width="23.2"
            height="28.8"
            rx="3.4"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
          />
          {/* Beveled chocolate squares */}
          {[0, 1].map((col) =>
            [0, 1].map((row) => (
              <rect
                key={`${col}-${row}`}
                x={15.2 + col * 9.6}
                y={11.2 + row * 8.4}
                width="7.8"
                height="6.6"
                rx="1.3"
                fill="#7f4938"
                stroke="#4b261d"
                strokeWidth="1.15"
              />
            )),
          )}
          {/* Specular chocolate glints */}
          <path d="M16.8 13 H20.8 M26.4 13 H30.4 M16.8 21.4 H20.4" stroke="#d5a992" strokeWidth="1.15" strokeLinecap="round" opacity="0.62" />
          {/* Peeled champagne-gold & burgundy paper wrapper */}
          <path
            d="M11.6 25.4 L18 22.8 L24 25.8 L30 22.8 L36.4 25.4 V36.8 C36.4 38.4 35.1 39.6 33.6 39.6 H14.4 C12.9 39.6 11.6 38.4 11.6 36.8 Z"
            fill={`url(#${uid}-b)`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Ribbon band & tiny heart seal on wrapper */}
          <rect x="12.4" y="30.6" width="23.2" height="4.8" fill="#b44f66" opacity="0.86" />
          <path
            d="M24 35 C24 35 21.2 33.4 21.2 31.8 C21.2 30.8 22.1 30.2 22.9 30.6 C23.5 30.8 23.8 31.2 24 31.6 C24.2 31.2 24.5 30.8 25.1 30.6 C25.9 30.2 26.8 30.8 26.8 31.8 C26.8 33.4 24 35 24 35 Z"
            fill="#fff7ee"
          />
        </>
      );
      break;

    case "Teddy Bear":
      defs = (
        <>
          <radialGradient id={uid + "-a"} cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#e8bf96" />
            <stop offset="58%" stopColor="#c58c61" />
            <stop offset="100%" stopColor="#945e3d" />
          </radialGradient>
          <radialGradient id={uid + "-b"} cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fff7ec" />
            <stop offset="100%" stopColor="#e9cfb4" />
          </radialGradient>
        </>
      );
      glyph = (
        <>
          <ellipse cx="24" cy="41.8" rx="11.5" ry="2.4" fill="#582c39" opacity="0.11" />
          {/* Round chibi teddy ears */}
          <circle cx="13.4" cy="14.6" r="5.2" fill={`url(#${uid}-a)`} stroke={ink} strokeWidth="1.6" />
          <circle cx="13.4" cy="14.6" r="2.6" fill="#f3dac2" />
          <circle cx="34.6" cy="14.6" r="5.2" fill={`url(#${uid}-a)`} stroke={ink} strokeWidth="1.6" />
          <circle cx="34.6" cy="14.6" r="2.6" fill="#f3dac2" />
          {/* Plump shaded teddy head */}
          <ellipse
            cx="24"
            cy="24.4"
            rx="13.2"
            ry="11.8"
            fill={`url(#${uid}-a)`}
            stroke={ink}
            strokeWidth="1.65"
          />
          {/* Soft highlight on crown */}
          <path d="M18.6 15.8 C20.6 14.6 23.4 14.4 25.8 14.9" stroke="#f9e3cc" strokeWidth="1.7" strokeLinecap="round" opacity="0.65" />
          {/* Cream muzzle */}
          <ellipse cx="24" cy="27.4" rx="5.8" ry="4.4" fill={`url(#${uid}-b)`} />
          {/* Shiny button eyes */}
          <circle cx="18.6" cy="22.8" r="1.6" fill={ink} />
          <circle cx="29.4" cy="22.8" r="1.6" fill={ink} />
          <circle cx="18.1" cy="22.3" r="0.55" fill="#ffffff" />
          <circle cx="28.9" cy="22.3" r="0.55" fill="#ffffff" />
          {/* Rosy cheeks */}
          <ellipse cx="15" cy="26.2" rx="2.1" ry="1.2" fill="#f29ca4" opacity="0.58" />
          <ellipse cx="33" cy="26.2" rx="2.1" ry="1.2" fill="#f29ca4" opacity="0.58" />
          {/* Stitched nose & smile */}
          <ellipse cx="24" cy="25.6" rx="2.1" ry="1.5" fill={ink} />
          <path d="M24 27.1 V28.8 M21.6 28.8 Q22.8 30.2 24 28.8 Q25.2 30.2 26.4 28.8" stroke={ink} strokeWidth="1.35" strokeLinecap="round" />
          {/* Dainty burgundy collar bow */}
          <path
            d="M24 36.2 C20.4 33.8 18 35.2 18.8 37.6 C19.5 39.2 22.2 38.4 24 37 C25.8 38.4 28.5 39.2 29.2 37.6 C30 35.2 27.6 33.8 24 36.2 Z"
            fill="#b94c65"
            stroke={ink}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="36.6" r="1.5" fill="#8f2d44" stroke={ink} strokeWidth="1.1" />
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
