import * as THREE from 'three';
import {
  AnimationClipSummary,
  AnimationLoopMode,
  AnimationPlaybackState,
  SkeletonCompatibilityReport,
} from '../types/assets';

function extractTrackTargetNodeName(trackName: string): string {
  // Three.js KeyframeTrack names look like "BoneName.quaternion" or "Armature/Hips.position"
  const dotIdx = trackName.indexOf('.');
  const nodePath = dotIdx >= 0 ? trackName.slice(0, dotIdx) : trackName;
  const slashIdx = nodePath.lastIndexOf('/');
  return slashIdx >= 0 ? nodePath.slice(slashIdx + 1) : nodePath;
}

const BONE_ALIAS_CANONICAL_MAP: Record<string, string> = {
  hips: 'hips',
  pelvis: 'hips',
  root: 'hips',
  spine: 'spine',
  spine01: 'spine',
  spine1: 'spine1',
  spine02: 'spine2',
  spine2: 'spine2',
  chest: 'spine2',
  upperchest: 'spine2',
  neck: 'neck',
  head: 'head',
  leftshoulder: 'leftshoulder',
  claviclel: 'leftshoulder',
  lclavicle: 'leftshoulder',
  leftarm: 'leftupperarm',
  leftupperarm: 'leftupperarm',
  upperarml: 'leftupperarm',
  lupperarm: 'leftupperarm',
  leftforearm: 'leftlowerarm',
  leftlowerarm: 'leftlowerarm',
  lowerarml: 'leftlowerarm',
  llowerarm: 'leftlowerarm',
  lefthand: 'lefthand',
  handl: 'lefthand',
  lhand: 'lefthand',
  rightshoulder: 'rightshoulder',
  clavicler: 'rightshoulder',
  rclavicle: 'rightshoulder',
  rightarm: 'rightupperarm',
  rightupperarm: 'rightupperarm',
  upperarmr: 'rightupperarm',
  rupperarm: 'rightupperarm',
  rightforearm: 'rightlowerarm',
  rightlowerarm: 'rightlowerarm',
  lowerarmr: 'rightlowerarm',
  rlowerarm: 'rightlowerarm',
  righthand: 'righthand',
  handr: 'righthand',
  rhand: 'righthand',
  leftupleg: 'leftupperleg',
  leftthigh: 'leftupperleg',
  thighl: 'leftupperleg',
  lthigh: 'leftupperleg',
  leftupperleg: 'leftupperleg',
  leftleg: 'leftlowerleg',
  leftshin: 'leftlowerleg',
  leftcalf: 'leftlowerleg',
  calfl: 'leftlowerleg',
  leftlowerleg: 'leftlowerleg',
  leftfoot: 'leftfoot',
  footl: 'leftfoot',
  lfoot: 'leftfoot',
  lefttoebase: 'lefttoes',
  lefttoes: 'lefttoes',
  rightupleg: 'rightupperleg',
  rightthigh: 'rightupperleg',
  thighr: 'rightupperleg',
  rthigh: 'rightupperleg',
  rightupperleg: 'rightupperleg',
  rightleg: 'rightlowerleg',
  rightshin: 'rightlowerleg',
  rightcalf: 'rightlowerleg',
  calfr: 'rightlowerleg',
  rightlowerleg: 'rightlowerleg',
  rightfoot: 'rightfoot',
  footr: 'rightfoot',
  rfoot: 'rightfoot',
  righttoebase: 'righttoes',
  righttoes: 'righttoes',
};

export function normalizeBoneName(rawName: string): string {
  const stripped = rawName
    .replace(/^mixamorig[:_]?/i, '')
    .replace(/^Armature\|/i, '')
    .replace(/^Bip0\d+[ _]?/i, '')
    .replace(/[._\-\s]/g, '')
    .toLowerCase();
  return BONE_ALIAS_CANONICAL_MAP[stripped] || stripped;
}

export function inspectTargetSkeleton(root: THREE.Object3D): {
  exactNames: Set<string>;
  canonicalToExact: Map<string, string>;
  boneNames: string[];
} {
  const exactNames = new Set<string>();
  const canonicalToExact = new Map<string, string>();
  const boneSet = new Set<string>();

  root.traverse((obj) => {
    if (obj.name) {
      exactNames.add(obj.name);
      const canon = normalizeBoneName(obj.name);
      if (canon && !canonicalToExact.has(canon)) {
        canonicalToExact.set(canon, obj.name);
      }
    }
    if ((obj as THREE.Bone).isBone && obj.name) {
      boneSet.add(obj.name);
    }
    const skinned = obj as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh && skinned.skeleton?.bones) {
      for (const bone of skinned.skeleton.bones) {
        if (bone.name) {
          boneSet.add(bone.name);
          exactNames.add(bone.name);
          const canon = normalizeBoneName(bone.name);
          if (canon && !canonicalToExact.has(canon)) {
            canonicalToExact.set(canon, bone.name);
          }
        }
      }
    }
  });

  return {
    exactNames,
    canonicalToExact,
    boneNames: Array.from(boneSet),
  };
}

export function evaluateAndAdaptClipForTarget(
  clip: THREE.AnimationClip,
  targetRoot: THREE.Object3D,
  options: { allowAliasRemapping?: boolean; stripUnmatchedTracks?: boolean } = {}
): { adaptedClip: THREE.AnimationClip | null; report: SkeletonCompatibilityReport } {
  const { allowAliasRemapping = true, stripUnmatchedTracks = true } = options;
  const targetInfo = inspectTargetSkeleton(targetRoot);

  const matchedNodes = new Set<string>();
  const unmatchedNodes = new Set<string>();
  const remappedNodes: Record<string, string> = {};
  const adaptedTracks: THREE.KeyframeTrack[] = [];

  for (const track of clip.tracks) {
    const sourceNode = extractTrackTargetNodeName(track.name);
    const dotIdx = track.name.indexOf('.');
    const propertySuffix = dotIdx >= 0 ? track.name.slice(dotIdx) : '';

    if (targetInfo.exactNames.has(sourceNode)) {
      matchedNodes.add(sourceNode);
      adaptedTracks.push(track.clone());
      continue;
    }

    if (allowAliasRemapping) {
      const canon = normalizeBoneName(sourceNode);
      const matchedTargetName = targetInfo.canonicalToExact.get(canon);
      if (matchedTargetName) {
        matchedNodes.add(matchedTargetName);
        remappedNodes[sourceNode] = matchedTargetName;
        const cloned = track.clone();
        cloned.name = `${matchedTargetName}${propertySuffix}`;
        adaptedTracks.push(cloned);
        continue;
      }
    }

    unmatchedNodes.add(sourceNode);
    if (!stripUnmatchedTracks) {
      adaptedTracks.push(track.clone());
    }
  }

  const totalTracks = clip.tracks.length;
  const matchedTracks = clip.tracks.reduce((acc, track) => {
    const sourceNode = extractTrackTargetNodeName(track.name);
    if (targetInfo.exactNames.has(sourceNode) || remappedNodes[sourceNode]) {
      return acc + 1;
    }
    return acc;
  }, 0);

  const matchRatio = totalTracks > 0 ? matchedTracks / totalTracks : 0;
  const status: SkeletonCompatibilityReport['status'] =
    matchRatio >= 0.85 ? 'full' : matchRatio > 0 ? 'partial' : 'incompatible';

  if (status === 'incompatible' || adaptedTracks.length === 0) {
    return {
      adaptedClip: null,
      report: {
        clipName: clip.name,
        totalTracks,
        matchedTracks: 0,
        matchRatio: 0,
        status: 'incompatible',
        matchedNodes: [],
        unmatchedNodes: Array.from(unmatchedNodes),
        remappedNodes: {},
        message:
          `Incompatible skeleton for "${clip.name}": 0 of ${totalTracks} animation tracks match the target model's bones/nodes.`,
      },
    };
  }

  const adaptedClip = new THREE.AnimationClip(clip.name, clip.duration, adaptedTracks);
  const remapCount = Object.keys(remappedNodes).length;

  return {
    adaptedClip,
    report: {
      clipName: clip.name,
      totalTracks,
      matchedTracks,
      matchRatio,
      status,
      matchedNodes: Array.from(matchedNodes),
      unmatchedNodes: Array.from(unmatchedNodes),
      remappedNodes,
      message:
        status === 'full'
          ? `Compatible (${matchedTracks}/${totalTracks} tracks matched${remapCount > 0 ? `, ${remapCount} bone aliases mapped` : ''}).`
          : `Partially compatible (${matchedTracks}/${totalTracks} tracks matched; ${unmatchedNodes.size} unmatched nodes skipped).`,
    },
  };
}

interface StoredClipEntry {
  clip: THREE.AnimationClip;
  sourceLabel: string;
}

export class GltfAnimationManager {
  private readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly clips = new Map<string, StoredClipEntry>();
  private readonly actions = new Map<string, THREE.AnimationAction>();
  private activeClipName: string | null = null;
  private loopMode: AnimationLoopMode = 'repeat';
  private speed = 1.0;
  private isPaused = false;
  private disposed = false;
  private finishedCallbacks = new Set<(clipName: string) => void>();

  private readonly onMixerFinished = (evt: { action: THREE.AnimationAction }) => {
    const clipName = evt.action.getClip().name;
    if (this.loopMode === 'once' && this.activeClipName === clipName) {
      this.isPaused = false;
    }
    this.finishedCallbacks.forEach((cb) => cb(clipName));
  };

  constructor(
    root: THREE.Object3D,
    initialClips: THREE.AnimationClip[] = [],
    sourceLabel = 'embedded'
  ) {
    this.root = root;
    this.mixer = new THREE.AnimationMixer(root);
    this.mixer.addEventListener('finished', this.onMixerFinished);
    if (initialClips.length > 0) {
      this.registerClips(initialClips, sourceLabel);
    }
  }

  public registerClips(clips: THREE.AnimationClip[], sourceLabel = 'embedded'): AnimationClipSummary[] {
    if (this.disposed) return [];
    const added: AnimationClipSummary[] = [];

    for (const rawClip of clips) {
      const baseName = rawClip.name && rawClip.name.trim() ? rawClip.name.trim() : `clip_${this.clips.size + 1}`;
      let uniqueName = baseName;
      let suffix = 2;
      while (this.clips.has(uniqueName)) {
        uniqueName = `${baseName} (${suffix++})`;
      }

      const clip = rawClip.clone();
      clip.name = uniqueName;
      this.clips.set(uniqueName, { clip, sourceLabel });
      added.push(this.summarizeClip(clip, sourceLabel));
    }
    return added;
  }

  public attachExternalClip(
    clip: THREE.AnimationClip,
    sourceLabel = 'external',
    options: { allowAliasRemapping?: boolean; stripUnmatchedTracks?: boolean } = {}
  ): { attachedName: string | null; report: SkeletonCompatibilityReport } {
    const { adaptedClip, report } = evaluateAndAdaptClipForTarget(clip, this.root, options);
    if (!adaptedClip) {
      return { attachedName: null, report };
    }
    const [summary] = this.registerClips([adaptedClip], sourceLabel);
    return {
      attachedName: summary?.name || adaptedClip.name,
      report,
    };
  }

  private summarizeClip(clip: THREE.AnimationClip, sourceLabel: string): AnimationClipSummary {
    const nodes = new Set<string>();
    for (const track of clip.tracks) {
      nodes.add(extractTrackTargetNodeName(track.name));
    }
    return {
      name: clip.name,
      duration: clip.duration,
      trackCount: clip.tracks.length,
      targetNodeNames: Array.from(nodes),
      sourceLabel,
    };
  }

  public listClips(): AnimationClipSummary[] {
    const out: AnimationClipSummary[] = [];
    this.clips.forEach(({ clip, sourceLabel }) => {
      out.push(this.summarizeClip(clip, sourceLabel));
    });
    return out;
  }

  public hasClip(clipName: string): boolean {
    return this.clips.has(clipName);
  }

  private getOrCreateAction(clipName: string): THREE.AnimationAction | null {
    const existing = this.actions.get(clipName);
    if (existing) return existing;
    const entry = this.clips.get(clipName);
    if (!entry) return null;
    const action = this.mixer.clipAction(entry.clip);
    this.actions.set(clipName, action);
    return action;
  }

  private applyLoopSettings(action: THREE.AnimationAction, mode: AnimationLoopMode): void {
    if (mode === 'once') {
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
    } else if (mode === 'pingpong') {
      action.setLoop(THREE.LoopPingPong, Infinity);
      action.clampWhenFinished = false;
    } else {
      action.setLoop(THREE.LoopRepeat, Infinity);
      action.clampWhenFinished = false;
    }
  }

  public play(
    clipName: string,
    options: {
      loopMode?: AnimationLoopMode;
      speed?: number;
      crossFadeSec?: number;
    } = {}
  ): boolean {
    if (this.disposed) return false;
    const nextAction = this.getOrCreateAction(clipName);
    if (!nextAction) return false;

    const targetLoop = options.loopMode ?? this.loopMode;
    const targetSpeed = options.speed ?? this.speed;
    const crossFadeSec = options.crossFadeSec ?? 0.25;

    this.loopMode = targetLoop;
    this.speed = targetSpeed;
    this.isPaused = false;
    this.mixer.timeScale = targetSpeed;

    const prevName = this.activeClipName;
    const prevAction = prevName && prevName !== clipName ? this.actions.get(prevName) : null;

    this.applyLoopSettings(nextAction, targetLoop);
    nextAction.enabled = true;
    nextAction.paused = false;
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.reset();

    if (prevAction && prevAction.isRunning() && crossFadeSec > 0) {
      nextAction.play();
      prevAction.crossFadeTo(nextAction, crossFadeSec, true);
    } else {
      this.stopAll();
      nextAction.fadeIn(Math.min(0.18, crossFadeSec)).play();
    }

    this.activeClipName = clipName;
    return true;
  }

  public crossFadeTo(
    clipName: string,
    durationSec = 0.3,
    options: { loopMode?: AnimationLoopMode; speed?: number } = {}
  ): boolean {
    return this.play(clipName, { ...options, crossFadeSec: durationSec });
  }

  public stop(clipName?: string): void {
    if (this.disposed) return;
    if (clipName) {
      const action = this.actions.get(clipName);
      action?.stop();
      if (this.activeClipName === clipName) {
        this.activeClipName = null;
        this.isPaused = false;
      }
      return;
    }
    this.stopAll();
  }

  public stopAll(): void {
    this.actions.forEach((action) => action.stop());
    this.activeClipName = null;
    this.isPaused = false;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (this.activeClipName) {
      const action = this.actions.get(this.activeClipName);
      if (action) {
        action.paused = paused;
      }
    }
  }

  public togglePause(): boolean {
    this.setPaused(!this.isPaused);
    return this.isPaused;
  }

  public setSpeed(speed: number): void {
    const clamped = Math.max(0.1, Math.min(3.0, speed));
    this.speed = clamped;
    this.mixer.timeScale = clamped;
  }

  public setLoopMode(mode: AnimationLoopMode): void {
    this.loopMode = mode;
    if (this.activeClipName) {
      const action = this.actions.get(this.activeClipName);
      if (action) {
        this.applyLoopSettings(action, mode);
      }
    }
  }

  public update(deltaSec: number): void {
    if (this.disposed || this.isPaused) return;
    const safeDt = Math.min(0.1, Math.max(0, deltaSec));
    if (safeDt > 0) {
      this.mixer.update(safeDt);
    }
  }

  public getPlaybackState(): AnimationPlaybackState {
    const activeEntry = this.activeClipName ? this.clips.get(this.activeClipName) : undefined;
    const activeAction = this.activeClipName ? this.actions.get(this.activeClipName) : undefined;
    return {
      activeClipName: this.activeClipName,
      isPlaying: Boolean(activeAction && activeAction.isRunning() && !this.isPaused),
      isPaused: this.isPaused,
      loopMode: this.loopMode,
      speed: this.speed,
      currentTime: activeAction ? activeAction.time : 0,
      duration: activeEntry ? activeEntry.clip.duration : 0,
    };
  }

  public addFinishedListener(cb: (clipName: string) => void): () => void {
    this.finishedCallbacks.add(cb);
    return () => this.finishedCallbacks.delete(cb);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopAll();
    this.mixer.removeEventListener('finished', this.onMixerFinished);
    this.mixer.uncacheRoot(this.root);
    this.actions.clear();
    this.clips.clear();
    this.finishedCallbacks.clear();
  }
}
