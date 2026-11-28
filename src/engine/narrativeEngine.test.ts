import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceNarrativeBeat,
  correctFactInMemory,
  createInitialCampaignState,
  extractNarrativeReplyLocally,
  getActiveBeat,
  getActiveScene,
  inspectDiscoveryClue,
  startOrSwitchLevel,
  submitPlayerReply,
} from './narrativeEngine';
import { getStoryLevels, STORY_LIST } from './story/chapters';
import { getEvidenceById } from './story/evidence';
import { GameState, LevelNumber, StoryId } from './types';

function playLevelWithSuggestions(
  initialState: GameState,
  pickSuggestion: (fieldKey: string, suggestionIds: string[]) => string = (_k, ids) => ids[0],
): GameState {
  let state = initialState;
  let guard = 0;
  while (state.subStage !== 'level_complete') {
    guard += 1;
    assert.ok(guard < 200, `Infinite loop in level ${state.level} of ${state.storyId}`);

    if (state.subStage === 'waiting_player') {
      const beat = getActiveBeat(state);
      assert.ok(beat.prompt, 'waiting_player must have an active prompt');
      const ids = beat.prompt.suggestions.map((s) => s.id);
      const chosenId = pickSuggestion(beat.prompt.fieldKey, ids);
      const chosen =
        beat.prompt.suggestions.find((s) => s.id === chosenId) ?? beat.prompt.suggestions[0];
      state = submitPlayerReply(state, {
        fieldKey: beat.prompt.fieldKey,
        fieldLabel: beat.prompt.fieldLabel,
        category: beat.prompt.category,
        rawAnswer: chosen.label,
        factValue: chosen.factValue,
        matchedOptionId: chosen.id,
        attitude: chosen.attitude,
        evasive: chosen.attitude === 'evasive',
        confidence: 1,
        detectedNote: 'Test choice',
        source: 'local',
      });
    } else {
      state = advanceNarrativeBeat(state);
    }
  }
  return state;
}

test('Story integrity: sequential levels, valid evidence refs, and valid fact keys across both stories', () => {
  for (const story of STORY_LIST) {
    const levels = getStoryLevels(story.id);
    assert.ok(levels.length > 0, `${story.id} has levels`);
    assert.ok(story.badge.includes(String(levels.length)), `${story.id} badge matches level count`);

    const sceneIds = new Set<string>();
    const beatIds = new Set<string>();
    const knownFieldKeys = new Set<string>();

    levels.forEach((lvl, idx) => {
      assert.equal(lvl.levelNumber, idx + 1, `${story.id} level sequential`);
      assert.ok(lvl.scenes.length > 0, `${story.id} level ${lvl.levelNumber} has scenes`);

      for (const scene of lvl.scenes) {
        assert.ok(!sceneIds.has(scene.id), `Duplicate scene id ${scene.id}`);
        sceneIds.add(scene.id);
        assert.ok(scene.beats.length > 0, `Scene ${scene.id} has beats`);

        for (const beat of scene.beats) {
          assert.ok(!beatIds.has(beat.id), `Duplicate beat id ${beat.id}`);
          beatIds.add(beat.id);

          if (beat.unlocksEvidenceId) {
            assert.ok(
              getEvidenceById(beat.unlocksEvidenceId, story.id),
              `Missing evidence ${beat.unlocksEvidenceId} in ${story.id}`,
            );
          }

          if (beat.discoveryClues) {
            for (const clue of beat.discoveryClues) {
              if (clue.evidenceId) {
                assert.ok(
                  getEvidenceById(clue.evidenceId, story.id),
                  `Missing clue evidence ${clue.evidenceId} in ${story.id}`,
                );
              }
            }
          }

          if (beat.conditionalTexts) {
            for (const ct of beat.conditionalTexts) {
              assert.ok(
                knownFieldKeys.has(ct.condition.factKey),
                `conditionalTexts references unknown/future factKey "${ct.condition.factKey}" in ${story.id} beat ${beat.id}`,
              );
            }
          }

          if (beat.prompt) {
            if (beat.prompt.citesEvidenceId) {
              assert.ok(
                getEvidenceById(beat.prompt.citesEvidenceId, story.id),
                `Missing cited evidence ${beat.prompt.citesEvidenceId} in ${story.id}`,
              );
            }
            for (const sug of beat.prompt.suggestions) {
              if (sug.contradictionCheck) {
                assert.ok(
                  knownFieldKeys.has(sug.contradictionCheck.againstFactKey),
                  `contradictionCheck references unknown/future factKey "${sug.contradictionCheck.againstFactKey}" in ${story.id} beat ${beat.id}`,
                );
              }
            }
            if (beat.prompt.conditionalFollowUp) {
              const fuKey = beat.prompt.conditionalFollowUp.condition.factKey;
              assert.ok(
                fuKey === beat.prompt.fieldKey || knownFieldKeys.has(fuKey),
                `conditionalFollowUp references unknown factKey "${fuKey}" in ${story.id} beat ${beat.id}`,
              );
            }
            knownFieldKeys.add(beat.prompt.fieldKey);
          }
        }
      }
    });
  }
});

test('Level 1 start does not duplicate tl_start and tl_lvl_1 timeline events', () => {
  const initial = createInitialCampaignState(false, 'heures_silencieuses');
  const started = startOrSwitchLevel(initial, 1);
  assert.equal(started.started, true);
  assert.equal(started.timelineEvents.filter((e) => e.level === 1).length, 1);
});

test('Locked levels cannot be started out of order', () => {
  const initial = createInitialCampaignState(false, 'heures_silencieuses');
  const lockedAttempt = startOrSwitchLevel(initial, 4);
  assert.equal(lockedAttempt.level, 1);
  assert.equal(lockedAttempt.started, false);
});

test('Contradiction detection triggers between Level 3 and Level 11 in Story 1', () => {
  let state = startOrSwitchLevel(createInitialCampaignState(false, 'heures_silencieuses'), 1);

  // Play Levels 1..10 while declaring "Chez soi toute la soirée" at Level 3 (lieu_soiree)
  for (let lvl = 1; lvl <= 10; lvl++) {
    state = startOrSwitchLevel(state, lvl as LevelNumber);
    state = playLevelWithSuggestions(state, (fieldKey, ids) =>
      fieldKey === 'lieu_soiree' ? 'l3_home_alone' : ids[0],
    );
  }

  // At Level 11, contradict Level 3 by claiming Bistro du Palais
  state = startOrSwitchLevel(state, 11);
  state = playLevelWithSuggestions(state, (fieldKey, ids) =>
    fieldKey === 'rappel_lieu_soiree' ? 'l11_recall_bistro' : ids[0],
  );

  const contradictedFact = state.facts.find((f) => f.key === 'rappel_lieu_soiree');
  assert.ok(contradictedFact, 'rappel_lieu_soiree fact recorded');
  assert.equal(contradictedFact.status, 'contradictoire');
  assert.equal(contradictedFact.discoveredByInvestigator, true);
  assert.ok(state.attitudeCounts.contradictory >= 1);
});

test('Follow-up beat text is appended to dialogue history when popped', () => {
  let state = startOrSwitchLevel(createInitialCampaignState(false, 'heures_silencieuses'), 1);
  // Deny knowing Alexandre at Level 1 to trigger conditionalFollowUp in Level 4
  state = playLevelWithSuggestions(state, (fieldKey, ids) =>
    fieldKey === 'relation_alexandre' ? 'l1_deny' : ids[0],
  );
  for (let lvl = 2; lvl <= 3; lvl++) {
    state = startOrSwitchLevel(state, lvl as LevelNumber);
    state = playLevelWithSuggestions(state);
  }
  state = startOrSwitchLevel(state, 4);
  let sawFollowUp = false;
  let guard = 0;
  while (state.subStage !== 'level_complete' && guard < 80) {
    guard++;
    if (state.subStage === 'waiting_player') {
      const beat = getActiveBeat(state);
      const prompt = beat.prompt!;
      const chosen = prompt.suggestions[0];
      state = submitPlayerReply(state, {
        fieldKey: prompt.fieldKey,
        fieldLabel: prompt.fieldLabel,
        category: prompt.category,
        rawAnswer: chosen.label,
        factValue: chosen.factValue,
        matchedOptionId: chosen.id,
        attitude: chosen.attitude,
        evasive: chosen.attitude === 'evasive',
        confidence: 1,
        detectedNote: 'Test',
        source: 'local',
      });
      if (state.queuedFollowUpBeat) {
        const fuText = state.queuedFollowUpBeat.text;
        state = advanceNarrativeBeat(state);
        assert.equal(state.activeLineText, fuText);
        assert.ok(state.dialogue.some((d) => d.text === fuText), 'follow-up appended to dialogue');
        sawFollowUp = true;
      }
    } else {
      state = advanceNarrativeBeat(state);
    }
  }
  assert.ok(sawFollowUp, 'Level 4 conditionalFollowUp exercised and logged');
});

test('Full campaign completion produces a valid verdict and clamps metrics within [0..100] for both stories', () => {
  for (const storyId of ['heures_silencieuses', 'dernier_vernissage'] as StoryId[]) {
    const levels = getStoryLevels(storyId);
    let state = createInitialCampaignState(false, storyId);

    for (let lvl = 1; lvl <= levels.length; lvl++) {
      state = startOrSwitchLevel(state, lvl as LevelNumber);
      state = playLevelWithSuggestions(state);
      assert.ok(state.pressure >= 0 && state.pressure <= 100);
      assert.ok(state.coherence >= 0 && state.coherence <= 100);
      assert.ok(state.credibility >= 0 && state.credibility <= 100);
      assert.ok(state.suspicion >= 5 && state.suspicion <= 98);
    }

    assert.equal(state.completedLevels.length, levels.length);
    assert.ok(state.campaignOutcome !== null, `${storyId} has campaignOutcome at final level`);
    assert.ok(state.campaignVerdictSummary.length > 20);
  }
});

test('Local extraction handles silence, defiant language, and memory fact editing', () => {
  let state = startOrSwitchLevel(createInitialCampaignState(false, 'heures_silencieuses'), 1);
  state = playLevelWithSuggestions(state);
  const firstEditable = state.facts.find((f) => f.editable && !f.discoveredByInvestigator);
  assert.ok(firstEditable, 'has editable fact');
  const edited = correctFactInMemory(state, firstEditable.id, 'Version précisée');
  const updated = edited.facts.find((f) => f.id === firstEditable.id)!;
  assert.equal(updated.value, 'Version précisée');
  assert.equal(updated.version, firstEditable.version + 1);

  const lvl1 = getStoryLevels('heures_silencieuses')[0];
  const promptBeat = lvl1.scenes.flatMap((s) => s.beats).find((b) => Boolean(b.prompt))!;
  const silenceExt = extractNarrativeReplyLocally(promptBeat.prompt!, 'Rien à dire');
  assert.equal(silenceExt.matchedOptionId, 'silence');
  assert.equal(silenceExt.attitude, 'silent');

  const defiantExt = extractNarrativeReplyLocally(promptBeat.prompt!, 'Pourquoi vous m accusez ? Je veux un avocat');
  assert.equal(defiantExt.attitude, 'defiant');
});

test('Discovery clue unlocks clue and evidence id cleanly', () => {
  let state = startOrSwitchLevel(createInitialCampaignState(false, 'dernier_vernissage'), 1);
  const scene = getActiveScene(state);
  assert.equal(scene.location, 'art_gallery');
  state = inspectDiscoveryClue(state, 'test-clue', 'ev2-01-liste-vip');
  assert.ok(state.discoveredClueIds.includes('test-clue'));
  assert.ok(state.discoveredEvidenceIds.includes('ev2-01-liste-vip'));
});
