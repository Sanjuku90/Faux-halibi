import * as THREE from 'three';
import { ExpressionMood } from '../engine/types';
import { InspectorRig } from './ProceduralModels';

export type InspectorExpressionState = 'neutral' | 'skeptical' | 'accusatory';

export function getExpressionFromSuspicion(
  suspicion: number,
  mood?: ExpressionMood,
): InspectorExpressionState {
  if (mood === 'accusatory') return 'accusatory';
  if (mood === 'skeptical' || mood === 'guarded') return 'skeptical';
  if (mood === 'empathetic') return 'neutral';
  if (suspicion >= 65) return 'accusatory';
  if (suspicion >= 38) return 'skeptical';
  return 'neutral';
}

interface PoseChannels {
  torsoLeanX: number;
  torsoPushZ: number;
  headPitchX: number;
  headTiltZ: number;
  leftBrowY: number;
  leftBrowRotZ: number;
  rightBrowY: number;
  rightBrowRotZ: number;
  leftEyelidY: number;
  rightEyelidY: number;
  mouthTiltZ: number;
  mouthCornersY: number;
  leftArmX: number;
  rightArmX: number;
  rightArmZ: number;
}

const POSE_TARGETS: Record<InspectorExpressionState, PoseChannels> = {
  neutral: {
    torsoLeanX: 0.03,
    torsoPushZ: 0.02,
    headPitchX: 0.0,
    headTiltZ: 0.0,
    leftBrowY: 0.004,
    leftBrowRotZ: 0.02,
    rightBrowY: 0.004,
    rightBrowRotZ: -0.02,
    leftEyelidY: 0.015,
    rightEyelidY: 0.015,
    mouthTiltZ: 0.0,
    mouthCornersY: 0.0,
    leftArmX: 0.0,
    rightArmX: 0.0,
    rightArmZ: 0.0,
  },
  skeptical: {
    torsoLeanX: -0.02,
    torsoPushZ: 0.01,
    headPitchX: -0.07,
    headTiltZ: 0.13,
    leftBrowY: 0.014,
    leftBrowRotZ: 0.18,
    rightBrowY: -0.006,
    rightBrowRotZ: -0.14,
    leftEyelidY: 0.013,
    rightEyelidY: 0.0085,
    mouthTiltZ: 0.09,
    mouthCornersY: -0.0015,
    leftArmX: 0.03,
    rightArmX: -0.06,
    rightArmZ: 0.05,
  },
  accusatory: {
    torsoLeanX: 0.22,
    torsoPushZ: 0.08,
    headPitchX: 0.13,
    headTiltZ: -0.04,
    leftBrowY: -0.01,
    leftBrowRotZ: -0.3,
    rightBrowY: -0.01,
    rightBrowRotZ: 0.3,
    leftEyelidY: 0.0075,
    rightEyelidY: 0.0075,
    mouthTiltZ: 0.0,
    mouthCornersY: -0.0045,
    leftArmX: -0.16,
    rightArmX: -0.24,
    rightArmZ: -0.1,
  },
};

export class InspectorExpressionAnimator {
  private rig: InspectorRig;
  private currentState: InspectorExpressionState = 'neutral';

  private wNeutral = 1;
  private wSkeptical = 0;
  private wAccusatory = 0;

  private reactionPulse = 0;
  private reactionKind: 'skeptical_snap' | 'accusatory_jab' = 'skeptical_snap';
  private nextBlinkAt = 2.8;

  private mixer: THREE.AnimationMixer;
  private pulseAction: THREE.AnimationAction;

  constructor(rig: InspectorRig) {
    this.rig = rig;
    this.rig.browGroup.name = 'CharacterBrowGroup';
    this.mixer = new THREE.AnimationMixer(this.rig.browGroup);

    const browPulseTrack = new THREE.NumberKeyframeTrack(
      '.position[z]',
      [0, 0.18, 0.55],
      [0.116, 0.123, 0.116],
    );
    const clip = new THREE.AnimationClip('BrowEmphasis', 0.55, [browPulseTrack]);
    this.pulseAction = this.mixer.clipAction(clip);
    this.pulseAction.loop = THREE.LoopOnce;
    this.pulseAction.clampWhenFinished = true;
  }

  public onSuspicionChanged(
    prevSuspicion: number,
    nextSuspicion: number,
    mood?: ExpressionMood,
  ) {
    const nextState = getExpressionFromSuspicion(nextSuspicion, mood);
    const delta = nextSuspicion - prevSuspicion;

    if (nextState !== this.currentState || delta >= 8) {
      this.currentState = nextState;
      if (nextState === 'accusatory' || delta >= 12) {
        this.reactionKind = 'accusatory_jab';
        this.reactionPulse = 1.0;
        this.pulseAction.reset().fadeIn(0.08).play();
      } else if (nextState === 'skeptical' || delta >= 5) {
        this.reactionKind = 'skeptical_snap';
        this.reactionPulse = 0.85;
        this.pulseAction.reset().fadeIn(0.1).play();
      }
    }
  }

  public update(
    delta: number,
    elapsed: number,
    suspicion: number,
    lookSideOverride: number | null,
    mood?: ExpressionMood,
    isTalking = false,
  ) {
    const targetState = getExpressionFromSuspicion(suspicion, mood);
    this.currentState = targetState;

    const targetN = targetState === 'neutral' ? 1 : 0;
    const targetS = targetState === 'skeptical' ? 1 : 0;
    const targetA = targetState === 'accusatory' ? 1 : 0;

    const blendLambda = 4.2;
    this.wNeutral = THREE.MathUtils.damp(this.wNeutral, targetN, blendLambda, delta);
    this.wSkeptical = THREE.MathUtils.damp(this.wSkeptical, targetS, blendLambda, delta);
    this.wAccusatory = THREE.MathUtils.damp(this.wAccusatory, targetA, blendLambda, delta);

    const wSum = this.wNeutral + this.wSkeptical + this.wAccusatory || 1;
    const wn = this.wNeutral / wSum;
    const ws = this.wSkeptical / wSum;
    const wa = this.wAccusatory / wSum;

    this.reactionPulse = THREE.MathUtils.damp(this.reactionPulse, 0, 3.2, delta);
    this.mixer.update(delta);

    const blend = (key: keyof PoseChannels) =>
      POSE_TARGETS.neutral[key] * wn +
      POSE_TARGETS.skeptical[key] * ws +
      POSE_TARGETS.accusatory[key] * wa;

    const breathe = Math.sin(elapsed * (1.4 + wa * 0.7)) * (0.008 + wa * 0.004);
    const skepticalMicroShake =
      ws * Math.sin(elapsed * 2.1) * 0.04 +
      (this.reactionKind === 'skeptical_snap' ? this.reactionPulse * 0.08 * Math.sin(elapsed * 12) : 0);
    const accusatoryJab =
      this.reactionKind === 'accusatory_jab' ? this.reactionPulse * 0.2 : 0;
    const talkNod = isTalking ? Math.sin(elapsed * 7.5) * 0.025 : 0;
    const talkMouthScaleY = isTalking
      ? 1 + Math.abs(Math.sin(elapsed * 13.5)) * 1.15
      : 1;

    this.rig.upperBody.rotation.x = blend('torsoLeanX') + breathe + accusatoryJab * 0.22;
    this.rig.upperBody.position.z = blend('torsoPushZ') + accusatoryJab * 0.05;

    this.rig.headGroup.rotation.x = blend('headPitchX') + accusatoryJab * 0.12 + talkNod;
    this.rig.headGroup.rotation.z = blend('headTiltZ');
    const idleYaw =
      lookSideOverride !== null
        ? lookSideOverride
        : Math.sin(elapsed * 0.45) * (0.05 * wn + 0.08 * ws) + skepticalMicroShake;
    this.rig.headGroup.rotation.y = THREE.MathUtils.damp(
      this.rig.headGroup.rotation.y,
      idleYaw,
      4.5,
      delta,
    );

    this.rig.leftBrow.position.y = blend('leftBrowY');
    this.rig.leftBrow.rotation.z = blend('leftBrowRotZ');
    this.rig.rightBrow.position.y = blend('rightBrowY');
    this.rig.rightBrow.rotation.z = blend('rightBrowRotZ');

    let blinkAmount = 0;
    if (elapsed >= this.nextBlinkAt) {
      const blinkProgress = (elapsed - this.nextBlinkAt) / 0.14;
      if (blinkProgress < 1) {
        blinkAmount = Math.sin(blinkProgress * Math.PI);
      } else {
        this.nextBlinkAt = elapsed + 2.6 + (suspicion > 60 ? 1.8 : 0.9);
      }
    }
    this.rig.leftEyelid.position.y = blend('leftEyelidY') - blinkAmount * 0.013;
    this.rig.rightEyelid.position.y = blend('rightEyelidY') - blinkAmount * 0.013;

    this.rig.mouthGroup.rotation.z = blend('mouthTiltZ');
    this.rig.mouthGroup.scale.y = THREE.MathUtils.damp(
      this.rig.mouthGroup.scale.y,
      talkMouthScaleY,
      14,
      delta,
    );
    const cornerOffset = blend('mouthCornersY');
    const leftCorner = this.rig.mouthGroup.children[1];
    const rightCorner = this.rig.mouthGroup.children[2];
    if (leftCorner && rightCorner) {
      leftCorner.position.y = cornerOffset;
      rightCorner.position.y = cornerOffset;
    }

    const penTap = ws * Math.abs(Math.sin(elapsed * 4.2)) * 0.045;
    const talkHand = isTalking ? Math.sin(elapsed * 3.8) * 0.04 : 0;
    this.rig.leftArm.rotation.x = blend('leftArmX') + talkHand * 0.5;
    this.rig.rightArm.rotation.x = blend('rightArmX') - penTap - accusatoryJab * 0.32 - talkHand;
    this.rig.rightArm.rotation.z = blend('rightArmZ');
  }
}
