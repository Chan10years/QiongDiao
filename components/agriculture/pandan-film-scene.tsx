import type { ReactNode } from "react";
import type { PandanPart } from "@/src/domain/agriculture/pandan-flow";
import { TeaTableSetting, TeaTableForeground } from "./tea-table-setting";
import { Contact } from "./pandan-art";
import { beat, mixPoint, type PandanChapter } from "./pandan-story";
import type { PandanFilm } from "./use-pandan-film";
import {
  iceWaterSpout,
  vesselPourTilt,
  ICE_WATER_INTERIOR,
  ICE_WATER_POUR_EDGE,
} from "./pandan-water-layout";
import {
  FilmBag,
  FilmBoard,
  FilmBowl,
  FilmCoconut,
  FilmGlass,
  FilmJar,
  FilmKnife,
  FilmLid,
  FilmMotor,
  FilmPitcher,
  FilmPot,
  FilmScissors,
  FilmSpoon,
  FilmStream,
  Frond,
  LeafPile,
  LeafRosette,
  MeatPile,
  LEAF_JUICE,
  COCONUT_MILK,
  PANDAN_MILK,
  FILM_JAR_INTERIOR,
  FILM_JAR_SPOUT,
  FILM_JAR_POUR_EDGE,
  FILM_BOWL_INTERIOR,
  FILM_POT_INTERIOR,
  LEAF_PIECE_PLACEMENTS,
} from "./pandan-film-art";

type Point = { x: number; y: number };
function Place({
  x,
  y,
  scale = 1,
  rotate = 0,
  children,
}: Point & { scale?: number; rotate?: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>{children}</g>;
}
function tip(position: Point, local: Point, angle: number, scale = 1) {
  const a = (angle * Math.PI) / 180;
  return {
    x: position.x + scale * (local.x * Math.cos(a) - local.y * Math.sin(a)),
    y: position.y + scale * (local.x * Math.sin(a) + local.y * Math.cos(a)),
  };
}
function Act({
  chapter,
  h,
  children,
  hit,
}: {
  chapter: PandanChapter;
  h: PandanFilm;
  children: ReactNode;
  hit: ReactNode;
}) {
  return (
    <g
      role="button"
      aria-label={chapter.action}
      aria-describedby="pandan-key-help"
      aria-disabled={!h.ready}
      tabIndex={h.ready ? 0 : -1}
      data-testid="pandan-action"
      className="pandan-film-action"
      {...h.bind}
    >
      <g className={h.ready && h.input === 0 && !h.holding ? "pandan-film-invite" : undefined}>
        {children}
      </g>
      <g fill="transparent" pointerEvents={h.ready ? "all" : "none"}>
        {hit}
      </g>
    </g>
  );
}
function Dish({ salt = false, amount = 1 }: { salt?: boolean; amount?: number }) {
  return (
    <FilmBowl>
      {amount > 0 && (
        <g
          transform={`translate(${(1 - amount) * 110} 0) scale(${0.2 + amount * 0.8} ${0.2 + amount * 0.8})`}
        >
          <path
            d={salt ? "M-30 5Q0-28 30 6Q0 23-30 5Z" : "M-65 12Q-33-51 5-23Q39-36 70 12Q0 39-65 12Z"}
            fill="#fffae7"
            stroke="#cbc4a3"
            strokeWidth="2"
          />
        </g>
      )}
    </FilmBowl>
  );
}

function Harvest({ chapter, h }: { chapter: PandanChapter; h: PandanFilm }) {
  const travel = beat(h.elapsed, 0, 1100);
  const landed = h.playing && h.elapsed >= 1100;
  const basket = { x: 620, y: 1390 };
  const landing = { x: basket.x - 170, y: basket.y - 11 + Math.min(2, h.picked) * 11 };
  const pos = h.playing ? mixPoint(h.from, landing, travel) : h.position;
  return (
    <>
      <g transform="translate(0 650)">
        <TeaTableSetting />
      </g>
      <g pointerEvents="none">
        <path d="M0 970Q310 931 500 990T862 951V1824H0Z" fill="#d9c88a" />
        <path
          d="M0 1040Q300 946 862 1030M0 1600Q450 1470 862 1560"
          fill="none"
          stroke="#c2b576"
          strokeWidth="15"
        />
        {[90, 360, 600, 795].map((x, i) => (
          <Place key={x} x={x} y={1010 + (i % 2) * 25} scale={0.22}>
            <LeafRosette />
          </Place>
        ))}
        <Place x={285} y={1440}>
          <LeafRosette picked />
        </Place>
      </g>
      <Place {...basket} scale={1.27}>
        <FilmBowl bamboo>
          <LeafPile count={Math.min(3, h.picked + (landed ? 1 : 0))} />
        </FilmBowl>
      </Place>
      {!landed && h.picked < 3 && (
        <Place {...pos} scale={1 - travel * 0.24} rotate={21 + travel * 60}>
          <Act
            chapter={chapter}
            h={h}
            hit={<path d="M-30 20C-60-150-13-340 78-465L113-442C57-221 53-115 30 18Z" />}
          >
            <Frond />
          </Act>
        </Place>
      )}
    </>
  );
}
const LEAF_ROWS = [-25, 0, 25];
const LEAF_CUT_START = 3500,
  LEAF_CUT_CYCLE = 400;
function Wash({ chapter, h }: { chapter: PandanChapter; h: PandanFilm }) {
  const t = h.elapsed,
    f = Math.max(0, t - chapter.lead);
  const basinIn = beat(t, 0, 850),
    boardIn = beat(f, 200, 1350);
  const leafMove = (i: number) => beat(t, 900 + i * 600, 1550 + i * 600);
  const leavesToBoard = (i: number) => beat(f, 1350 + i * 650, 2050 + i * 650);
  const basinAway = beat(f, 3400, 4950);
  const cutting = Math.max(0, Math.min(18, (f - LEAF_CUT_START) / LEAF_CUT_CYCLE));
  const snips = Math.min(18, Math.floor(cutting) + (cutting % 1 >= 0.5 ? 1 : 0));
  const dumping = beat(f, 13400 - 1800, 13400 - 450);
  const boardAway = beat(f, 13000, 13500);
  const boardAngle = dumping * -31;
  const board = mixPoint({ x: 455, y: 1210 }, { x: 495, y: 1040 }, dumping);
  board.x += (1 - boardIn) * 750 + boardAway * 850;
  const selected = Math.min(17, Math.floor(cutting)),
    row = Math.floor(selected / 6),
    n = selected % 6;
  const cutX = 96 - n * 48;
  const previousCut = Math.max(0, selected - 1),
    toolMove = beat((cutting % 1) * LEAF_CUT_CYCLE, 0, 140);
  const tool = mixPoint(
    { x: 96 - (previousCut % 6) * 48, y: LEAF_ROWS[Math.floor(previousCut / 6)] - 92 },
    { x: cutX, y: LEAF_ROWS[row] - 92 },
    toolMove,
  );
  const transferCount = [0, 1, 2].filter((i) => leafMove(i) >= 1).length;
  return (
    <>
      <Place x={220} y={1340} scale={1.27}>
        <FilmBowl bamboo>
          <LeafPile count={3 - [0, 1, 2].filter((i) => leafMove(i) > 0).length} />
          <LeafPile
            segments
            count={
              Array.from({ length: 18 }, (_, i) => beat(f, 11600 + i * 48, 12250 + i * 48)).filter(
                (v) => v === 1,
              ).length
            }
          />
        </FilmBowl>
      </Place>
      <Place x={640 + (1 - basinIn) * 550 + basinAway * 550} y={1240} scale={1.14}>
        <Act chapter={chapter} h={h} hit={<ellipse rx={168} ry={70} />}>
          <FilmBowl liquid="#c3dfd4" amount={0.82}>
            <LeafPile
              count={transferCount - [0, 1, 2].filter((i) => leavesToBoard(i) > 0).length}
              movement={h.holding ? Math.sin(h.input * 16) * 0.25 : 0}
            />
            {h.holding && (
              <g fill="none" stroke="#edf6e7" strokeWidth="2.5">
                <ellipse rx={130} ry={35} />
                <ellipse rx={88} ry={23} />
              </g>
            )}
          </FilmBowl>
        </Act>
      </Place>
      {[0, 1, 2].map((i) => {
        const v = leafMove(i),
          w = leavesToBoard(i);
        if (v > 0 && v < 1)
          return (
            <Place
              key={i}
              x={220 + 420 * v}
              y={1340 - 100 * v - 120 * Math.sin(v * Math.PI)}
              scale={1.15}
            >
              <LeafPile count={1} />
            </Place>
          );
        if (w > 0 && w < 1)
          return (
            <Place
              key={i}
              x={640 - 185 * w}
              y={1240 - 30 * w - 95 * Math.sin(w * Math.PI)}
              scale={1.14 - w * 0.14}
            >
              <LeafPile count={1} />
            </Place>
          );
        return null;
      })}
      {boardIn > 0 && boardAway < 1 && (
        <Place {...board} rotate={boardAngle}>
          <FilmBoard>
            {LEAF_ROWS.map((y, i) => {
              if (leavesToBoard(i) < 1) return null;
              const cuts = Math.max(0, Math.min(6, snips - i * 6));
              const right = 144 - cuts * 48;
              return (
                <g key={i} data-layer="film-cut-leaf" data-cuts={cuts}>
                  {cuts < 6 && (
                    <g transform={`translate(0 ${y})`}>
                      <path
                        d={`M-144-9L${right}-9V9H-144Z`}
                        fill="#579944"
                        stroke="#3e7539"
                        strokeWidth="1.5"
                      />
                      <path d={`M-144-2H${right}`} stroke="#b6cf78" fill="none" />
                    </g>
                  )}
                </g>
              );
            })}
          </FilmBoard>
          {f >= 3500 && f < LEAF_CUT_START + 18 * LEAF_CUT_CYCLE && (
            <Place {...tool} rotate={-90}>
              <FilmScissors
                closed={f >= LEAF_CUT_START ? Math.sin((cutting % 1) * Math.PI) ** 2 : 0}
              />
            </Place>
          )}
          {Array.from({ length: snips }, (_, i) => {
            const y = LEAF_ROWS[Math.floor(i / 6)],
              x = 120 - (i % 6) * 48;
            const settle = beat(
              f,
              LEAF_CUT_START + i * LEAF_CUT_CYCLE + LEAF_CUT_CYCLE * 0.5,
              LEAF_CUT_START + (i + 1) * LEAF_CUT_CYCLE,
            );
            if (dumping > 0) return null;
            return (
              <Place key={i} x={x} y={y + settle * 8} rotate={settle * (i % 2 ? 5 : -5)}>
                <LeafPiece />
              </Place>
            );
          })}
        </Place>
      )}
      {dumping > 0 &&
        Array.from({ length: 18 }, (_, i) => {
          const drop = beat(f, 11600 + i * 48, 12250 + i * 48);
          if (drop >= 1) return null;
          const source = tip(
            board,
            { x: 120 - (i % 6) * 48, y: LEAF_ROWS[Math.floor(i / 6)] + 8 },
            boardAngle,
          );
          const destination = {
            x: 220 + 1.27 * LEAF_PIECE_PLACEMENTS[i][0] * 0.84,
            y: 1340 + 1.27 * (LEAF_PIECE_PLACEMENTS[i][1] * 0.7 - 6),
          };
          const p = mixPoint(source, destination, drop);
          return (
            <Place
              key={i}
              {...p}
              scale={1 + drop * 0.27}
              rotate={boardAngle * (1 - drop) + LEAF_PIECE_PLACEMENTS[i][2] * drop}
            >
              <LeafPiece />
            </Place>
          );
        })}
    </>
  );
}
function LeafPiece() {
  return (
    <g pointerEvents="none" data-layer="film-cut-piece">
      <path d="M-23-9H23V9H-23Z" fill="#559342" stroke="#3e7539" strokeWidth="1.5" />
      <path d="M-23-2H23M-23 3H23" fill="none" stroke="#b6cf78" strokeWidth="1.2" />
    </g>
  );
}
function Mill({ green, h }: { green: boolean; h: PandanFilm }) {
  const t = h.elapsed,
    lift = beat(t, 100, 1100),
    lower = beat(t, 3100, 3800),
    water = beat(t, 4000, 6000),
    waterLift = beat(t, 3100, 3950),
    waterReturn = beat(t, 6100, 7000),
    grind = beat(t, 7300, 10000);
  const source = mixPoint({ x: 220, y: 1340 }, { x: 350, y: 790 }, lift * (1 - lower));
  const waterPos = mixPoint({ x: 690, y: 1420 }, { x: 665, y: 790 }, waterLift * (1 - waterReturn));
  const waterTilt =
    vesselPourTilt(ICE_WATER_INTERIOR, ICE_WATER_POUR_EDGE, 0.84 - 0.7 * water) *
    waterLift *
    (1 - waterReturn);
  const lidDrop = beat(t, 6700, 7300);
  const sourceScale = green ? 1.27 : 0.83;
  const loadingLip = tip(source, { x: 165, y: 0 }, lift * (1 - lower) * 42, sourceScale);
  const units = green ? 18 : 12;
  const departed = Array.from({ length: units }, (_, i) => 1300 + i * 80).filter(
    (start) => t > start,
  ).length;
  const arrived = Array.from({ length: units }, (_, i) => 1650 + i * 80).filter(
    (end) => t >= end,
  ).length;
  return (
    <g
      data-cue={
        t < 3100 ? "load" : t < 6700 ? "water" : t < 7300 ? "lid" : t < 10000 ? "grind" : "rest"
      }
    >
      <Place x={520 + 550 * (1 - beat(t, 0, 700))} y={1110}>
        <FilmMotor running={t >= 7300 && t < 10000} />
        <FilmJar
          green={green}
          loaded={arrived / units}
          fill={water * 0.76}
          grind={grind}
          lid={t >= 6700}
          lidOffset={-90 * (1 - lidDrop)}
        />
      </Place>
      <Place {...source} rotate={lift * (1 - lower) * 42} scale={sourceScale}>
        <FilmBowl bamboo shadow={lift * (1 - lower) < 0.1}>
          {green ? (
            <LeafPile segments count={units - departed} />
          ) : (
            <MeatPile count={units - departed} />
          )}
        </FilmBowl>
      </Place>
      {t > 1300 && t < 3000 && (
        <g data-layer="film-falling-material">
          {Array.from({ length: units }, (_, i) => {
            const start = 1300 + i * 80,
              f = beat(t, start, start + 350);
            if (t <= start || f >= 1) return null;
            return (
              <Place
                key={i}
                x={loadingLip.x + (520 - loadingLip.x) * f}
                y={loadingLip.y + (960 - loadingLip.y) * f * f}
                rotate={f * 65 + i * 20}
                scale={0.42}
              >
                <g transform={green ? "translate(78 6)" : "translate(85 -9)"}>
                  {green ? <LeafPile segments count={1} /> : <MeatPile count={1} />}
                </g>
              </Place>
            );
          })}
        </g>
      )}
      <Place x={690} y={1530}>
        <Contact width={96} />
      </Place>
      <Place {...waterPos}>
        <FilmPitcher
          fill={0.84 - 0.7 * water}
          ice
          pouring={t > 4000 && t < 6000}
          tilt={waterTilt}
          color="#a8d4c7"
        />
      </Place>
      {t > 4000 && t < 6000 && (
        <FilmStream
          from={iceWaterSpout(waterPos, waterTilt)}
          to={{ x: 520, y: 930 }}
          color="#bbded0"
          width={10}
        />
      )}
    </g>
  );
}
function Strain({ green, chapter, h }: { green: boolean; chapter: PandanChapter; h: PandanFilm }) {
  const t = h.elapsed,
    pour = beat(t, 800, 2300),
    gather = beat(t, 2450, 3600),
    finish = beat(t - chapter.lead, 0, chapter.duration);
  const color = green ? LEAF_JUICE : COCONUT_MILK;
  const jarFill = 0.76 * (1 - pour),
    angle =
      vesselPourTilt(FILM_JAR_INTERIOR, FILM_JAR_POUR_EDGE, Math.max(0.01, jarFill)) *
      beat(t, 600, 800) *
      (1 - beat(t, 2400, 3000));
  const jarLift = beat(t, 0, 600),
    jarScale = 1 - jarLift * 0.35;
  const jarPos = mixPoint(
    mixPoint(
      { x: 520, y: 1110 },
      { x: 480 - tip({ x: 0, y: 0 }, FILM_JAR_SPOUT, angle, jarScale).x, y: 1010 },
      jarLift,
    ),
    { x: 750, y: 1420 },
    beat(t, 2400, 3500),
  );
  const lidPosition = mixPoint({ x: 520, y: 920 }, { x: 190, y: 1420 }, beat(t, 0, 850));
  const bagPos = mixPoint({ x: 480, y: 1290 }, { x: 480, y: 1125 }, gather);
  const squeeze = h.holding
    ? 0.4 + Math.sin(h.input * 28) * 0.2
    : h.playing
      ? 0.3 * (1 - finish)
      : 0;
  return (
    <>
      <Place x={480} y={1340 + 340 * (1 - jarLift)} scale={1.16}>
        <FilmBowl liquid={color} amount={0.08 * pour + h.input * 0.8} cloth={gather < 0.8}>
          {gather < 0.8 && <ellipse rx={110} ry={35} fill={color} opacity={pour * (1 - gather)} />}
        </FilmBowl>
      </Place>
      <Place x={520 - 900 * jarLift} y={1110}>
        <FilmMotor />
      </Place>
      <Place {...jarPos} scale={jarScale}>
        <FilmJar
          green={green}
          fill={jarFill}
          grind={1}
          pouring={t > 800 && t < 2300}
          tilt={angle}
        />
      </Place>
      <Place {...lidPosition} scale={1 - beat(t, 0, 850) * 0.35}>
        {t >= 850 && <Contact y={17} width={103} />}
        <FilmLid />
      </Place>
      {t > 800 && t < 2300 && (
        <FilmStream
          from={tip(jarPos, FILM_JAR_SPOUT, angle, jarScale)}
          to={{ x: 480, y: 1330 }}
          color={color}
          width={17}
        />
      )}
      {gather > 0 && (
        <Place {...bagPos} scale={0.42 + gather * 0.58}>
          <Act chapter={chapter} h={h} hit={<path d="M-80-160H80V145H-80Z" />}>
            <FilmBag green={green} squeeze={squeeze} />
          </Act>
        </Place>
      )}
      {(h.holding || h.playing) && !h.complete && (
        <FilmStream
          from={{ x: 480, y: bagPos.y + 121 * (1 + squeeze * 0.05) }}
          to={{ x: 480, y: 1340 + 1.16 * (20 - (0.08 + h.input * 0.8) * 27) }}
          color={color}
          width={3 + 8 * (1 - finish)}
        />
      )}
    </>
  );
}
function OpenCoconut({ chapter, h }: { chapter: PandanChapter; h: PandanFilm }) {
  const t = h.elapsed,
    lift = beat(t, 1800, 2600),
    drain = beat(t, 2800, 4800),
    back = beat(t, 5100, 5900),
    crack = beat(t, 6500, 8000),
    spread = beat(t, 8000, 9000);
  const pos = mixPoint({ x: 415, y: 1215 }, { x: 615, y: 1030 }, lift * (1 - back)),
    rotation = 118 * lift * (1 - back);
  const awl = Math.abs(Math.sin(t / 180)) * 30;
  return (
    <>
      <Place x={430} y={1310}>
        <FilmBoard />
      </Place>
      <Place x={655} y={1400} scale={0.55}>
        <FilmBowl liquid="#d1e1ce" amount={drain * 0.8} />
      </Place>
      {spread === 0 ? (
        <Place {...pos} rotate={rotation}>
          <Act chapter={chapter} h={h} hit={<ellipse rx={129} ry={133} />}>
            <FilmCoconut hole={t >= 1550} />
          </Act>
          {t > 6000 && (
            <path
              d={`M-98-11L-59 ${crack * 9}L-28-7L0 8L37-5L77 11L115-10`}
              fill="none"
              stroke="#57482f"
              strokeWidth={crack * 6}
            />
          )}
        </Place>
      ) : (
        <>
          <Place x={415 - spread * 120} y={1240 + spread * 30} rotate={-spread * 12}>
            <FilmCoconut open />
          </Place>
          <Place x={415 + spread * 153} y={1240 - spread * 40} rotate={spread * 12}>
            <FilmCoconut open />
          </Place>
        </>
      )}
      {h.playing && t < 1600 && (
        <Place x={430} y={1127 - awl} rotate={-12}>
          <path d="M-4-85H5L4 17L0 24L-4 16Z" fill="#cad3bd" stroke="#7b8062" strokeWidth="2" />
          <path
            d="M-13-129Q0-137 13-129L10-83H-10Z"
            fill="#b88e58"
            stroke="#796447"
            strokeWidth="3"
          />
        </Place>
      )}
      {t > 2800 && t < 4800 && (
        <FilmStream
          from={tip(pos, { x: 20, y: -65 }, rotation)}
          to={{ x: 650, y: 1390 }}
          color="#dce9d6"
          width={7}
        />
      )}
      {t > 6100 && t < 7950 && (
        <Place x={481} y={1125 - Math.abs(Math.sin((t - 6100) / 190)) * 65} rotate={-24}>
          <path d="M-6-110H7V1H-6Z" fill="#ad8753" stroke="#756443" strokeWidth="3" />
          <path d="M-30-6H34V22H-30Z" fill="#667365" stroke="#566347" strokeWidth="3" />
        </Place>
      )}
    </>
  );
}
function Flesh({ chapter, h }: { chapter: PandanChapter; h: PandanFilm }) {
  const t = h.elapsed,
    scoop = beat(t, 400, 2600),
    trim = beat(t, 3000, 4700),
    cut = beat(t, 5000, 7100),
    collect = beat(t, 7100, 8000);
  const piece = mixPoint({ x: 295, y: 1260 }, { x: 445, y: 1300 }, scoop);
  return (
    <>
      <Place x={430 + collect * 800} y={1310}>
        <FilmBoard />
      </Place>
      <Place x={295 - collect * 700} y={1270} rotate={-12}>
        <Act chapter={chapter} h={h} hit={<ellipse cy={15} rx={112} ry={95} />}>
          <FilmCoconut open meat={scoop < 0.7} />
        </Act>
      </Place>
      <Place x={568 + collect * 650} y={1200} rotate={12}>
        <FilmCoconut open meat={scoop < 0.7} />
      </Place>
      {h.playing && (
        <>
          {t < 2900 && (
            <Place
              x={285 + scoop * 160}
              y={1230 + scoop * 70}
              rotate={50 - scoop * 75}
              scale={0.72}
            >
              <FilmSpoon />
            </Place>
          )}
          {cut < 1 && (
            <Place {...piece} scale={1 - cut * 0.6}>
              <path
                d="M-92 12Q-69-32-3-17Q54-29 88 6L76 29Q0 50-85 32Z"
                fill="#f6f2de"
                stroke="#b9b291"
                strokeWidth="3"
              />
              <path
                d="M-92 12Q-69-32-3-17Q54-29 88 6L76 29Q0 50-85 32Z"
                fill="#886243"
                opacity={1 - trim}
              />
            </Place>
          )}
          {t >= 3000 && t < 7100 && (
            <Place
              x={540 - cut * 40}
              y={1290 + (t < 4700 ? Math.sin(t / 140) * 6 : -Math.abs(Math.sin(t / 140)) * 38)}
              rotate={-5}
            >
              <FilmKnife />
            </Place>
          )}
          <Place x={170} y={1470} scale={0.48}>
            <FilmBowl bamboo>
              {trim > 0 && <path d="M-78 7L-18-3L60 8L57 17L-24 10L-79 17Z" fill="#956c45" />}
            </FilmBowl>
          </Place>
          <Place x={440 - collect * 220} y={1340} scale={0.85}>
            <LeafOrMeat green={false} count={collect < 0.85 ? Math.floor(cut * 12) : 0} />
          </Place>
        </>
      )}
      <Place x={220} y={1340} scale={0.83}>
        <FilmBowl bamboo>{collect > 0.85 && <MeatPile />}</FilmBowl>
      </Place>
    </>
  );
}
function LeafOrMeat({ green, count }: { green: boolean; count: number }) {
  return green ? <LeafPile segments count={count} /> : <MeatPile count={count} />;
}
function Combine({ chapter, h }: { chapter: PandanChapter; h: PandanFilm }) {
  const t = h.elapsed,
    lift = beat(t, 100, 1100),
    pour = beat(t, 1300, 3300),
    back = beat(t, 3500, 4400),
    sweet = beat(t, 4500, 5450),
    salted = beat(t, 6000, 6600),
    finish = beat(t - chapter.lead, 0, chapter.duration);
  const pos = mixPoint({ x: 675, y: 1235 }, { x: 610, y: 1000 }, lift * (1 - back)),
    fill = 0.84 * (1 - pour);
  const angle =
    vesselPourTilt(ICE_WATER_INTERIOR, ICE_WATER_POUR_EDGE, Math.max(0.015, fill)) *
    lift *
    (1 - back);
  const sugarPos = mixPoint(
    { x: 215, y: 1365 },
    { x: 415, y: 1250 },
    beat(t, 4300, 4700) * (1 - beat(t, 5600, 5900)),
  );
  const saltPos = mixPoint(
    { x: 215, y: 1500 },
    { x: 435, y: 1260 },
    beat(t, 5900, 6200) * (1 - beat(t, 6700, 7100)),
  );
  const spoon = {
    x: 455 + h.stir * (1 - finish),
    y: 1320 + (h.stir / 70) ** 2 * 12 - finish * 190,
  };
  const sugarAngle = beat(t, 4300, 4500) * 55 * (1 - beat(t, 5600, 5900));
  const saltAngle = beat(t, 5900, 6000) * 55 * (1 - beat(t, 6700, 7100));
  const seasoningLip =
    t < 5700
      ? tip(sugarPos, { x: 165, y: 0 }, sugarAngle, 0.38)
      : tip(saltPos, { x: 165, y: 0 }, saltAngle, 0.31);
  return (
    <>
      <Place x={455} y={1320}>
        <FilmPot
          green={pour}
          heat={t >= 7100 && finish < 0.8}
          sugar={sweet > 0.6}
          stirred={h.input}
        />
      </Place>
      <Place x={675} y={1353}>
        <Contact width={94} />
      </Place>
      <Place {...pos}>
        <FilmPitcher color={LEAF_JUICE} fill={fill} pouring={t > 1300 && t < 3300} tilt={angle} />
      </Place>
      {t > 1300 && t < 3300 && (
        <FilmStream
          from={iceWaterSpout(pos, angle)}
          to={{ x: 455, y: 1320 }}
          color={LEAF_JUICE}
          width={14}
        />
      )}
      <Place {...sugarPos} scale={0.38} rotate={sugarAngle}>
        <Dish amount={1 - sweet} />
      </Place>
      <Place {...saltPos} scale={0.31} rotate={saltAngle}>
        <Dish salt amount={1 - salted} />
      </Place>
      {((t > 4500 && t < 5450) || (t > 6000 && t < 6600)) && (
        <g fill="#faf7df" data-layer="film-seasoning">
          {(t < 5450 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2]).map((i) => {
            const fall = ((t - (t < 5450 ? 4500 : 6000)) / 240 + i / 8) % 1;
            return (
              <circle
                key={i}
                cx={seasoningLip.x + (455 - seasoningLip.x) * fall + Math.sin(i * 7) * 2 * fall}
                cy={seasoningLip.y + (1320 - seasoningLip.y) * fall * fall}
                r={t < 5450 ? 3 : 1.6}
              />
            );
          })}
        </g>
      )}
      {t >= 7100 && (
        <Place {...spoon} rotate={-18 + h.stir * 0.04}>
          <Act chapter={chapter} h={h} hit={<path d="M-170-172H170V63H-170Z" />}>
            <FilmSpoon />
          </Act>
        </Place>
      )}
    </>
  );
}
function Icebox({ open = 0, children }: { open?: number; children?: ReactNode }) {
  return (
    <g pointerEvents="none">
      <Contact y={345} width={153} />
      <path
        d="M-139-179L123-192L144-165V328L-139 343Z"
        fill="#648974"
        stroke="#61785d"
        strokeWidth="4"
      />
      <path d="M-125-161L117-173V304L-125 316Z" fill="#d8e2c9" stroke="#6b8061" strokeWidth="4" />
      <path d="M-114 113L101 104M-114 206L101 198" fill="none" stroke="#9eae8b" strokeWidth="6" />
      {children}
      <g transform={`translate(${-open * 215} 0) scale(${1 - open * 0.27} 1)`}>
        <path d="M-139-179L123-192V328L-139 343Z" fill="#aec4a1" stroke="#637b5d" strokeWidth="4" />
        <path d="M-139-32L122-43" fill="none" stroke="#638165" strokeWidth="4" />
        <path d="M83 23L83 91M83-140V-97" stroke="#e9dfb9" strokeWidth="10" strokeLinecap="round" />
        <path d="M-108-153L-108-64" fill="none" stroke="#d8e0bd" strokeWidth="4" />
      </g>
    </g>
  );
}
function Settle({ h }: { h: PandanFilm }) {
  const t = h.elapsed,
    lift = beat(t, 0, 800),
    pour = beat(t, 900, 2300),
    gather = beat(t, 2450, 3450),
    filter = beat(t, 3500, 4800),
    bagAway = beat(t, 4800, 5400),
    bowlLift = beat(t, 4850, 5300),
    transfer = beat(t, 5350, 6400),
    remove = beat(t, 6450, 6950),
    cool = beat(t, 6500, 7200),
    cover = beat(t, 7200, 7500),
    enter = beat(t, 7650, 8150),
    door = beat(t, 8150, 8400),
    hour = beat(t, 8450, 9650),
    leave = beat(t, 9700, 11000);
  const potAngle =
    vesselPourTilt(FILM_POT_INTERIOR, { x: 171, y: 0 }, Math.max(0.0001, (1 - pour) * 0.48), 1) *
    lift;
  const pot = mixPoint(
    { x: 455, y: 1320 },
    { x: 480 - tip({ x: 0, y: 0 }, { x: 171, y: 0 }, potAngle, 0.67).x, y: 1080 },
    lift,
  );
  const bowl = mixPoint({ x: 1040, y: 1340 }, { x: 480, y: 1340 }, beat(t, 0, 900));
  const bowlAngle =
    vesselPourTilt(
      FILM_BOWL_INTERIOR,
      { x: -164, y: 0 },
      Math.max(0.0001, 0.85 * (1 - transfer) * 0.48),
    ) * bowlLift;
  bowl.y -= bowlLift * 210;
  bowl.x +=
    bowlLift * (335 - tip({ x: 0, y: 0 }, { x: -164, y: 0 }, bowlAngle, 1.14).x - 480) +
    remove * 800;
  const bag = { x: 480 - bagAway * 950, y: 1320 - gather * 210 };
  const fridge = beat(t, 7100, 7650) * (1 - beat(t, 10100, 11000)),
    fridgeX = 1040 - fridge * 345;
  const pitcher = mixPoint(
      mixPoint({ x: 335, y: 1420 }, { x: 695, y: 1130 }, enter),
      { x: 660, y: 1255 },
      leave,
    ),
    size = 1 - enter * 0.4 + leave * 0.4;
  const lid = (label: string) => (
    <g
      data-layer={label}
      transform={"translate(" + leave * 180 + " " + (-28 * (1 - cover) - 70 * leave) + ")"}
    >
      <ellipse cy={-101} rx={76} ry={23} fill="#d9c293" stroke="#7b7251" strokeWidth="3" />
      <ellipse cy={-117} rx={18} ry={8} fill="#7b956e" />
    </g>
  );
  const vessel = (
    <>
      <FilmPitcher fill={0.84 * transfer} color={PANDAN_MILK} />
      {cover > 0 && leave < 0.95 && lid("film-pitcher-cover")}
    </>
  );
  return (
    <g
      data-cue={
        t < 3500
          ? "fine-filter"
          : t < 6500
            ? "strain"
            : t < 7200
              ? "cool"
              : t < 7650
                ? "cover"
                : t < 9700
                  ? "chill"
                  : "ready"
      }
    >
      {remove < 1 && (
        <Place x={455 - beat(t, 600, 1000) * 1000} y={1320}>
          <path
            d="M-182 127L180 127L198 173Q0 209-198 173Z"
            fill="#477c61"
            stroke="#71654a"
            strokeWidth="3.5"
          />
          <ellipse cy={130} rx={157} ry={31} fill="#a69562" stroke="#71654a" strokeWidth="3" />
          <circle cx={74} cy={166} r={17} fill="#e4c993" stroke="#71654a" strokeWidth="3" />
          <path d="M74 155V166" stroke="#617547" strokeWidth="3" />
        </Place>
      )}
      {remove < 1 && (
        <Place
          x={pot.x - beat(t, 2300, 3200) * 900}
          y={pot.y + beat(t, 2300, 3200) * 200}
          rotate={potAngle * (1 - beat(t, 2300, 3200))}
          scale={1 - lift * 0.33}
        >
          <FilmPot
            green={1}
            stirred={1}
            burner={false}
            amount={1 - pour}
            fluidTilt={potAngle * (1 - beat(t, 2300, 3200))}
          />
        </Place>
      )}
      {remove < 1 && (
        <Place {...bowl} scale={1.14} rotate={bowlAngle}>
          <FilmBowl
            shadow={bowlLift === 0}
            cloth={gather < 0.85}
            liquid={PANDAN_MILK}
            amount={filter * 0.85 * (1 - transfer)}
            fluidTilt={bowlAngle}
          >
            {gather < 0.85 && (
              <ellipse rx={110} ry={35} fill={PANDAN_MILK} opacity={pour * (1 - gather)} />
            )}
          </FilmBowl>
        </Place>
      )}
      {t > 900 && t < 2300 && (
        <FilmStream
          from={tip(pot, { x: 171, y: 0 }, potAngle, 0.67)}
          to={{ x: 480, y: 1330 }}
          color={PANDAN_MILK}
          width={18}
        />
      )}
      {gather > 0 && bagAway < 1 && (
        <Place {...bag} scale={0.45 + gather * 0.55}>
          <FilmBag squeeze={filter * 0.35} />
        </Place>
      )}
      {t > 3500 && t < 4800 && (
        <FilmStream
          from={{ x: 480, y: bag.y + 125 }}
          to={{ x: 480, y: 1340 + 20 - filter * 23 }}
          color={PANDAN_MILK}
          width={7}
        />
      )}
      {t > 5350 && t < 6400 && (
        <FilmStream
          from={tip(bowl, { x: -164, y: 0 }, bowlAngle, 1.14)}
          to={{ x: 335, y: 1330 }}
          color={PANDAN_MILK}
          width={12}
        />
      )}
      {enter === 0 && (
        <Place x={335} y={1420}>
          <Contact y={119} width={97} />
          {vessel}
        </Place>
      )}
      {transfer === 1 && cool < 1 && (
        <g
          className="pandan-film-steam"
          stroke="#f8f2d7"
          strokeWidth="3"
          fill="none"
          opacity={(1 - cool) * 0.6}
        >
          <path d="M297 1270q-9-25 1-48M365 1270q9-25-1-47" />
        </g>
      )}
      {fridge > 0 && (
        <Place x={fridgeX} y={1095} scale={0.83}>
          <Icebox open={1 - door + leave}>
            {enter > 0 && (
              <Place
                x={(pitcher.x - fridgeX) / 0.83}
                y={(pitcher.y - 1095) / 0.83}
                scale={size / 0.83}
              >
                {vessel}
              </Place>
            )}
          </Icebox>
        </Place>
      )}
      {fridge === 0 && enter > 0 && (
        <Place x={660} y={1255}>
          <Contact y={119} width={97} />
          <FilmPitcher fill={0.84} color={PANDAN_MILK} />
        </Place>
      )}
      {t > 8450 && t < 9700 && (
        <Place x={310} y={1140}>
          <circle r={52} fill="#f2e6be" stroke="#8c9369" strokeWidth="4" />
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d="M0-41V-34"
              transform={"rotate(" + i * 90 + ")"}
              stroke="#8c9369"
              strokeWidth="3"
            />
          ))}
          <path
            d="M0 0V-33"
            transform={"rotate(" + hour * 360 + ")"}
            stroke="#63794d"
            strokeWidth="3"
          />
          <path d="M0 0L-18-13" stroke="#63794d" strokeWidth="5" />
          <text y={81} textAnchor="middle" fill="#617346" fontSize={23}>
            冷藏 · 一小时
          </text>
        </Place>
      )}
      {leave > 0 && (
        <Place x={380 - 460 * (1 - leave)} y={1355}>
          <FilmGlass />
        </Place>
      )}
    </g>
  );
}
function Serve({ chapter, h }: { chapter: PandanChapter; h: PandanFilm }) {
  const t = h.elapsed,
    lift = beat(t, 0, 950),
    pour = beat(t, 1200, 3450),
    back = beat(t, 3550, 4800);
  const pos = h.playing
    ? mixPoint(mixPoint(h.from, { x: 525, y: 1120 }, lift), { x: 660, y: 1255 }, back)
    : h.position;
  const fill = 0.84 * (1 - pour),
    angle =
      vesselPourTilt(ICE_WATER_INTERIOR, ICE_WATER_POUR_EDGE, Math.max(0.006, fill)) *
      lift *
      (1 - back);
  return (
    <>
      <Place x={660} y={1375}>
        <Contact width={97} />
      </Place>
      <Place x={380} y={1355}>
        <FilmGlass amount={pour} />
      </Place>
      <Place {...pos}>
        <Act chapter={chapter} h={h} hit={<path d="M-110-115H149V120H-110Z" />}>
          <FilmPitcher
            fill={fill}
            color={PANDAN_MILK}
            pouring={t > 1200 && t < 3450}
            tilt={angle}
          />
        </Act>
      </Place>
      {t > 1200 && t < 3450 && (
        <FilmStream
          from={iceWaterSpout(pos, angle)}
          to={{ x: 380, y: 1498 - pour * 183 }}
          color={PANDAN_MILK}
          width={12}
        />
      )}
    </>
  );
}

export function PandanFilmScene({
  part,
  chapter,
  h,
}: {
  part: PandanPart;
  chapter: PandanChapter;
  h: PandanFilm;
}) {
  const kind = chapter.kind;
  return (
    <>
      {kind !== "harvest" && <TeaTableSetting />}
      <g className="pandan-film-station" data-scene={kind}>
        {kind === "harvest" && <Harvest chapter={chapter} h={h} />}
        {kind === "wash" && <Wash chapter={chapter} h={h} />}
        {kind === "mill" && <Mill green={part === "pandan"} h={h} />}
        {kind === "strain" && <Strain green={part === "pandan"} chapter={chapter} h={h} />}
        {kind === "open" && <OpenCoconut chapter={chapter} h={h} />}
        {kind === "flesh" && <Flesh chapter={chapter} h={h} />}
        {kind === "combine" && <Combine chapter={chapter} h={h} />}
        {kind === "settle" && <Settle h={h} />}
        {kind === "serve" && <Serve chapter={chapter} h={h} />}
      </g>
      <TeaTableForeground />
    </>
  );
}

export function PandanFilmChoice({
  pandanDone,
  coconutDone,
}: {
  pandanDone: boolean;
  coconutDone: boolean;
}) {
  return (
    <>
      <TeaTableSetting />
      <Place x={275} y={1235} scale={0.72}>
        {pandanDone ? (
          <>
            <Contact y={117} width={91} />
            <FilmPitcher color={LEAF_JUICE} />
          </>
        ) : (
          <FilmBowl bamboo>
            <LeafPile count={9} />
          </FilmBowl>
        )}
      </Place>
      <Place x={625} y={1215} scale={0.87}>
        {coconutDone ? (
          <>
            <Contact y={117} width={91} />
            <FilmPitcher color={COCONUT_MILK} />
          </>
        ) : (
          <>
            <Contact y={130} width={125} />
            <FilmCoconut />
            <Place x={-90} y={80} scale={0.65} rotate={-18}>
              <FilmCoconut open />
            </Place>
          </>
        )}
      </Place>
      <TeaTableForeground />
    </>
  );
}
export function PandanFilmFinished() {
  return (
    <>
      <TeaTableSetting />
      <Place x={660} y={1255}>
        <Contact y={119} width={97} />
        <FilmPitcher fill={0} color={PANDAN_MILK} />
      </Place>
      <Place x={380} y={1355}>
        <FilmGlass amount={1} />
      </Place>
      <TeaTableForeground />
    </>
  );
}
