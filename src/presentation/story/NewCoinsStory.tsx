import { lazy, Suspense, useMemo, useReducer, useState } from 'react';
import {
  broadcastBlock,
  CHEAT_CLAIMS,
  genesisCoinbase,
  HALVING_INTERVAL,
  MAX_SUPPLY_SAT,
  message,
  NEW_COINS_SCENES,
  SAT_PER_BTC,
  type CoinPart,
  type QuizId,
} from '@application/index';
import { useI18n } from '../i18n';
import { usePrefersReducedMotion } from '../stepper/useStepper';
import { formatBtc } from './btc';
import {
  CheatPanel,
  CoinbasePanel,
  NetworkPanel,
  RecapPanel,
  RulePanel,
} from './panels/NewCoinsPanels';
import { StoryShell, useSceneIndex } from './StoryShell';
import { initialStory, storyReducer } from './storyReducer';
import type { Broadcast } from './three/NetworkGlobe';

const NewCoinsCanvas = lazy(() => import('./three/NewCoinsCanvas'));

const HONEST = CHEAT_CLAIMS[0] ?? 50n * SAT_PER_BTC;

/**
 * Chapter 2, "New coins": where the 50 BTC really came from, the rule that
 * limits every block, a cheat the whole network refuses, and a network that
 * keeps going with nodes switched off. Same frame and pacing as chapter 1.
 */
export function NewCoinsStory() {
  const { t, translate, formatNumber } = useI18n();
  const { index, scene, go } = useSceneIndex(NEW_COINS_SCENES);
  const [state, dispatch] = useReducer(storyReducer, undefined, initialStory);
  const motion = !usePrefersReducedMotion();
  const story = useMemo(() => genesisCoinbase(), []);

  const [guess, setGuess] = useState<CoinPart>();
  const [era, setEra] = useState(0);
  const [claim, setClaim] = useState(1);
  const [offline, setOffline] = useState<ReadonlySet<number>>(new Set());
  const [cheatCast, setCheatCast] = useState<Broadcast>();
  const [netCast, setNetCast] = useState<Broadcast>();
  const [answers, setAnswers] = useState<Partial<Record<QuizId, string>>>({});
  const [sends, setSends] = useState(0);

  const send = (sat: bigint, off: ReadonlySet<number>) => {
    setSends((n) => n + 1);
    return { ...broadcastBlock(sat, off), id: sends + 1 };
  };
  const toggle = (n: number) =>
    setOffline((prev) => {
      const next = new Set(prev);
      if (!next.delete(n)) next.add(n);
      return next;
    });

  // The globe shows the block sent in this scene; the recap keeps the last one.
  const castFor =
    scene.id === 'cheat'
      ? cheatCast
      : scene.id === 'network' || scene.id === 'recap'
        ? netCast
        : undefined;

  const body =
    state.layer === 'code' && scene.code !== undefined
      ? scene.code
      : translate(
          message(`story.new-coins.${scene.id}.${state.layer}`, {
            interval: formatNumber(HALVING_INTERVAL),
            max: formatBtc(MAX_SUPPLY_SAT, formatNumber),
          }),
        );

  return (
    <StoryShell
      chapter="new-coins"
      scenes={NEW_COINS_SCENES}
      index={index}
      go={go}
      layer={state.layer}
      onLayer={(layer) => dispatch({ type: 'layer', layer })}
      body={body}
      stage={
        <Suspense fallback={<p className="story-loading">{t('story.loading')}</p>}>
          <NewCoinsCanvas
            scene={scene.id}
            revealed={guess !== undefined}
            guess={guess}
            headline={story.headline}
            rewardSat={formatNumber(Number(story.rewardSat))}
            era={era}
            offline={offline}
            broadcast={castFor}
            onToggle={toggle}
            labels={{
              input: t('story.new-coins.label.input'),
              output: t('story.new-coins.label.output'),
              cap: t('story.new-coins.label.cap', {
                value: formatBtc(MAX_SUPPLY_SAT, formatNumber),
              }),
              you: t('story.new-coins.label.you'),
            }}
            motion={motion}
          />
        </Suspense>
      }
      act={
        <>
          {scene.id === 'coinbase' && (
            <CoinbasePanel story={story} guess={guess} onGuess={setGuess} />
          )}
          {scene.id === 'rule' && <RulePanel era={era} onEra={setEra} />}
          {scene.id === 'cheat' && (
            <CheatPanel
              claim={claim}
              onClaim={setClaim}
              broadcast={cheatCast}
              onSend={() => setCheatCast(send(CHEAT_CLAIMS[claim] ?? HONEST, new Set()))}
            />
          )}
          {scene.id === 'network' && (
            <NetworkPanel
              offline={offline}
              onToggle={toggle}
              onReset={() => setOffline(new Set())}
              broadcast={netCast}
              onSend={() => setNetCast(send(HONEST, offline))}
            />
          )}
          {scene.id === 'recap' && (
            <RecapPanel
              answers={answers}
              onAnswer={(id, option) => setAnswers((prev) => ({ ...prev, [id]: option }))}
            />
          )}
        </>
      }
    />
  );
}
