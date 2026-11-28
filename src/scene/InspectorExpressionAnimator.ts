import * as THREE from 'three';
import { ExpressionMood } from '../engine/types';
import { InspectorRig } from './ProceduralModels';

export type InspectorExpressionState = 'neutral' | 'skeptical' | 'accusatory';

export type CharacterPoseMode =
  | 'seated_interrogation'
  | 'standing_gallery'
  | 'standing_reserve'
  | 'car_driver'
  | 'confrontation_tense';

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
  private poseMode: CharacterPoseMode = 'seated_interrogation';

  private wNeutral = 1;
  private wSkeptical = 0;
  private wAccusatory = 0;

  private reactionPulse = 0;
  private reactionKind:
    | 'skeptical_snap'
    | 'accusatory_jab'
    | 'contradiction_shock'
    | 'gesture_emphasize'
    | 'note_taking'
    | 'adjust_glasses' = 'skeptical_snap';
  private nextBlinkAt = 2.8;
  private nextGlassesAdjustAt = 7.5;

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

  public setPoseMode(mode: CharacterPoseMode) {
    this.poseMode = mode;
    const isStanding = mode === 'standing_gallery' || mode === 'standing_reserve';
    const isCarDriver = mode === 'car_driver';
    this.rig.chairGroup.visible = !isStanding && !isCarDriver;
    this.rig.legsGroup.visible = isStanding;
    this.rig.seatedLegsGroup.visible = !isStanding;
    if (this.rig.penMesh) {
      this.rig.penMesh.visible = mode === 'seated_interrogation' || mode === 'confrontation_tense';
    }
  }

  public triggerReaction(
    kind: 'contradiction_shock' | 'gesture_emphasize' | 'note_taking' | 'adjust_glasses',
  ) {
    this.reactionKind = kind;
    this.reactionPulse =
      kind === 'contradiction_shock'
        ? 1.15
        : kind === 'note_taking'
        ? 1.1
        : kind === 'adjust_glasses'
        ? 1.0
        : 0.78;
    this.pulseAction.reset().fadeIn(0.06).play();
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

    // Periodic subtle glasses adjustment when skeptical / thoughtful & not mid-shock
    if (
      this.rig.glassesGroup.visible &&
      !isTalking &&
      elapsed >= this.nextGlassesAdjustAt &&
      this.reactionPulse < 0.08
    ) {
      this.nextGlassesAdjustAt = elapsed + 9.5 + (suspicion > 50 ? 2.5 : 4.5);
      if (targetState !== 'accusatory') {
        this.triggerReaction('adjust_glasses');
      }
    }

    const pulseDecay = this.reactionKind === 'note_taking' ? 1.45 : 2.6;
    this.reactionPulse = THREE.MathUtils.damp(this.reactionPulse, 0, pulseDecay, delta);
    this.mixer.update(delta);

    const blend = (key: keyof PoseChannels) =>
      POSE_TARGETS.neutral[key] * wn +
      POSE_TARGETS.skeptical[key] * ws +
      POSE_TARGETS.accusatory[key] * wa;

    const isStanding =
      this.poseMode === 'standing_gallery' || this.poseMode === 'standing_reserve';
    const isCarDriver = this.poseMode === 'car_driver';
    const isConfrontation = this.poseMode === 'confrontation_tense';

    const targetUpperY = isStanding ? 0.86 : 0.51;
    this.rig.upperBody.position.y = THREE.MathUtils.damp(
      this.rig.upperBody.position.y,
      targetUpperY,
      8.0,
      delta,
    );

    const breathe = Math.sin(elapsed * (1.4 + wa * 0.7)) * (0.009 + wa * 0.004);
    const skepticalMicroShake =
      ws * Math.sin(elapsed * 2.1) * 0.04 +
      (this.reactionKind === 'skeptical_snap' ? this.reactionPulse * 0.08 * Math.sin(elapsed * 12) : 0);
    const accusatoryJab =
      this.reactionKind === 'accusatory_jab' ? this.reactionPulse * 0.24 : 0;
    const shockRecoil =
      this.reactionKind === 'contradiction_shock' ? this.reactionPulse * 0.24 : 0;
    const emphasisGesture =
      this.reactionKind === 'gesture_emphasize' ? this.reactionPulse : 0;
    const noteTakingAmount =
      this.reactionKind === 'note_taking' ? Math.min(1, this.reactionPulse) : 0;
    const glassesAdjustAmount =
      this.reactionKind === 'adjust_glasses' ? Math.min(1, this.reactionPulse) : 0;

    this.rig.notepadGroup.visible =
      !isCarDriver && (noteTakingAmount > 0.08 || (isStanding && this.poseMode === 'standing_reserve'));

    const talkNod = isTalking ? Math.sin(elapsed * 7.5) * 0.028 : 0;
    const talkMouthScaleY = isTalking
      ? 1 + Math.abs(Math.sin(elapsed * 13.5)) * 1.18
      : 1;

    // Guarded crossed-arms stance when guarded or skeptical in confrontation / standing
    const guardedFold =
      !isCarDriver &&
      !isTalking &&
      noteTakingAmount < 0.15 &&
      glassesAdjustAmount < 0.15 &&
      (mood === 'guarded' || (isConfrontation && suspicion >= 45))
        ? 1
        : 0;

    // Pose-specific body sway, shoulder yaw & arm choreography
    let modeTorsoX = 0;
    let modeTorsoY = 0;
    let modeTorsoZ = 0;
    let modeShiftX = 0;
    let modeHeadPitch = 0;
    let modeHeadYaw = 0;
    let modeLeftArmX = 0;
    let modeLeftArmY = 0;
    let modeLeftArmZ = 0;
    let modeRightArmX = 0;
    let modeRightArmY = 0;
    let modeRightArmZ = 0;

    if (this.poseMode === 'standing_gallery') {
      modeShiftX = Math.sin(elapsed * 0.65) * 0.024;
      modeTorsoZ = Math.sin(elapsed * 0.65) * 0.025;
      modeTorsoY = Math.sin(elapsed * 0.45) * 0.07;
      modeTorsoX = -0.03 + Math.sin(elapsed * 1.1) * 0.015;
      modeLeftArmX = 0.28 + Math.sin(elapsed * 0.9) * 0.03; // relaxed down/across waist
      modeLeftArmZ = -0.14;
      modeRightArmX = isTalking
        ? -0.26 - Math.sin(elapsed * 3.4) * 0.14
        : 0.12 + Math.sin(elapsed * 0.8) * 0.04;
      modeRightArmZ = isTalking ? 0.16 : 0.06;
    } else if (this.poseMode === 'standing_reserve') {
      // Periodically glances down toward UV easel & evidence table while holding notepad
      const inspectCycle = Math.max(0, Math.sin(elapsed * 0.52));
      modeTorsoY = -0.12 + inspectCycle * 0.18;
      modeTorsoX = 0.06 + inspectCycle * 0.08;
      modeHeadPitch = inspectCycle * 0.16;
      modeHeadYaw = -0.15 * inspectCycle;
      modeLeftArmX = -0.08;
      modeLeftArmY = 0.16;
      modeLeftArmZ = -0.06;
      modeRightArmX = -0.34 - inspectCycle * 0.18 - (isTalking ? Math.sin(elapsed * 4.1) * 0.1 : 0);
      modeRightArmZ = -0.12;
    } else if (isCarDriver) {
      // Seated facing steering wheel, turning head toward passenger camera when engaging
      modeTorsoY = 0.06 + Math.sin(elapsed * 0.7) * 0.025;
      modeTorsoZ = Math.sin(elapsed * 1.9) * 0.008;
      modeHeadYaw = 0.28 + Math.sin(elapsed * 0.85) * 0.1;
      modeLeftArmX = -0.26;
      modeLeftArmY = -0.02;
      modeLeftArmZ = -0.05;
      modeRightArmX = -0.18 + (isTalking ? Math.sin(elapsed * 3.2) * 0.07 : 0);
      modeRightArmY = 0.04;
      modeRightArmZ = 0.04;
    } else if (isConfrontation) {
      // Sharp defensive / assertive posture
      modeTorsoY = Math.sin(elapsed * 0.5) * 0.06;
      modeLeftArmX = -0.18 + (isTalking ? Math.sin(elapsed * 3.2) * 0.07 : 0);
      modeLeftArmZ = -0.18;
      modeRightArmX = -0.22 - (isTalking ? Math.cos(elapsed * 4.0) * 0.11 : 0);
      modeRightArmZ = 0.16;
    }

    if (guardedFold > 0) {
      modeTorsoX -= 0.04;
      modeTorsoY += 0.08;
      modeLeftArmX = -0.18;
      modeLeftArmY = 0.56;
      modeLeftArmZ = -0.16;
      modeRightArmX = -0.24;
      modeRightArmY = -0.56;
      modeRightArmZ = 0.16;
    }

    this.rig.upperBody.position.x = THREE.MathUtils.damp(
      this.rig.upperBody.position.x,
      modeShiftX,
      5.0,
      delta,
    );
    this.rig.upperBody.rotation.x =
      blend('torsoLeanX') * (isStanding ? 0.45 : 1) +
      modeTorsoX +
      breathe +
      accusatoryJab * 0.24 +
      noteTakingAmount * 0.14 -
      shockRecoil * 0.45;
    this.rig.upperBody.rotation.y = THREE.MathUtils.damp(
      this.rig.upperBody.rotation.y,
      modeTorsoY + (this.reactionKind === 'contradiction_shock' ? this.reactionPulse * 0.14 : 0),
      5.0,
      delta,
    );
    this.rig.upperBody.rotation.z = modeTorsoZ;
    this.rig.upperBody.position.z =
      blend('torsoPushZ') * (isStanding ? 0.35 : 1) + accusatoryJab * 0.05 - shockRecoil * 0.12;

    this.rig.headGroup.rotation.x =
      blend('headPitchX') +
      modeHeadPitch +
      accusatoryJab * 0.12 +
      noteTakingAmount * 0.24 +
      talkNod -
      shockRecoil * 0.28 +
      emphasisGesture * 0.08 * Math.sin(elapsed * 8.0);
    this.rig.headGroup.rotation.z =
      blend('headTiltZ') +
      glassesAdjustAmount * 0.09 +
      (this.reactionKind === 'contradiction_shock' ? this.reactionPulse * 0.12 : 0);

    const idleYaw =
      lookSideOverride !== null
        ? lookSideOverride
        : modeHeadYaw + Math.sin(elapsed * 0.45) * (0.05 * wn + 0.08 * ws) + skepticalMicroShake;
    this.rig.headGroup.rotation.y = THREE.MathUtils.damp(
      this.rig.headGroup.rotation.y,
      idleYaw,
      4.5,
      delta,
    );

    const browShockLift = shockRecoil * 0.035;
    this.rig.leftBrow.position.y = blend('leftBrowY') + browShockLift;
    this.rig.leftBrow.rotation.z = Math.PI / 2 + blend('leftBrowRotZ');
    this.rig.rightBrow.position.y = blend('rightBrowY') + browShockLift;
    this.rig.rightBrow.rotation.z = Math.PI / 2 + blend('rightBrowRotZ');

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

    const penTap =
      !isStanding && !isCarDriver ? ws * Math.abs(Math.sin(elapsed * 4.2)) * 0.045 : 0;
    const talkHand = isTalking ? Math.sin(elapsed * 3.8) * 0.055 : 0;
    const noteScribble =
      noteTakingAmount > 0.08 ? Math.sin(elapsed * 16.0) * 0.08 * noteTakingAmount : 0;
    const glassesHandLift = glassesAdjustAmount * 0.86;

    const armBlendScale = isStanding ? 0.3 : isCarDriver ? 0.25 : 1;

    this.rig.leftArm.rotation.x = THREE.MathUtils.damp(
      this.rig.leftArm.rotation.x,
      blend('leftArmX') * armBlendScale +
        modeLeftArmX +
        talkHand * 0.45 -
        noteTakingAmount * 0.14,
      6.5,
      delta,
    );
    this.rig.leftArm.rotation.y = THREE.MathUtils.damp(
      this.rig.leftArm.rotation.y,
      modeLeftArmY + noteTakingAmount * 0.18,
      6.5,
      delta,
    );
    this.rig.leftArm.rotation.z = THREE.MathUtils.damp(
      this.rig.leftArm.rotation.z,
      modeLeftArmZ,
      6.5,
      delta,
    );
    this.rig.rightArm.rotation.x = THREE.MathUtils.damp(
      this.rig.rightArm.rotation.x,
      blend('rightArmX') * armBlendScale +
        modeRightArmX -
        penTap -
        accusatoryJab * (isCarDriver ? 0.1 : 0.32) -
        emphasisGesture * (isCarDriver ? 0.12 : 0.24) -
        glassesHandLift -
        noteScribble -
        talkHand,
      6.5,
      delta,
    );
    this.rig.rightArm.rotation.y = THREE.MathUtils.damp(
      this.rig.rightArm.rotation.y,
      modeRightArmY - glassesAdjustAmount * 0.24 - noteTakingAmount * 0.12,
      6.5,
      delta,
    );
    this.rig.rightArm.rotation.z = THREE.MathUtils.damp(
      this.rig.rightArm.rotation.z,
      blend('rightArmZ') * (isCarDriver ? 0.25 : 1) +
        modeRightArmZ +
        glassesAdjustAmount * 0.16 +
        noteTakingAmount * 0.2,
      6.5,
      delta,
    );
  }
}
