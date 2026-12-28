import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export type LangoMood = 'idle' | 'wave' | 'greeting' | 'think' | 'celebrate' | 'celebrating' | 'teach' | 'talk' | 'speaking' | 'listening' | 'jump' | 'encourage' | 'dance';

/** Original Lango vector layers with the supplied motion study timings. */
export function LangoMascot({ mood = 'idle', size = 150 }: { mood?: LangoMood; size?: number }) {
  const [float] = useState(() => new Animated.Value(0));
  const [wiggle] = useState(() => new Animated.Value(0));
  const [celebrate] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(0));
  const [talk] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (mounted) setReduceMotion(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver }),
        Animated.timing(float, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver }),
      ]),
    );
    loop.start();
    const wiggleLoop = Animated.loop(Animated.sequence([
      Animated.timing(wiggle, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver }),
      Animated.timing(wiggle, { toValue: 0, duration: 1900, easing: Easing.inOut(Easing.sin), useNativeDriver }),
    ]));
    if (mood === 'dance' || mood === 'talk' || mood === 'speaking' || mood === 'wave' || mood === 'greeting' || mood === 'teach' || mood === 'listening') wiggleLoop.start();
    const blinkLoop = Animated.loop(Animated.sequence([
      Animated.delay(2030),
      Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver }),
      Animated.timing(blink, { toValue: 0, duration: 90, useNativeDriver }),
      Animated.delay(2490),
    ]));
    blinkLoop.start();
    const talkLoop = Animated.loop(Animated.sequence([
      Animated.timing(talk, { toValue: 1, duration: 110, useNativeDriver }),
      Animated.timing(talk, { toValue: 0, duration: 110, useNativeDriver }),
    ]));
    if (mood === 'talk' || mood === 'speaking') talkLoop.start();
    if (mood === 'celebrate' || mood === 'celebrating' || mood === 'jump') {
      Animated.sequence([
        Animated.timing(celebrate, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver }),
        Animated.timing(celebrate, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.cubic), useNativeDriver }),
      ]).start();
    } else {
      celebrate.setValue(0);
    }
    return () => { loop.stop(); wiggleLoop.stop(); blinkLoop.stop(); talkLoop.stop(); celebrate.stopAnimation(); };
  }, [blink, celebrate, float, mood, reduceMotion, talk, useNativeDriver, wiggle]);

  const breathY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const rewardY = celebrate.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });
  const rewardScale = celebrate.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });
  const blinkScale = blink.interpolate({ inputRange: [0, 1], outputRange: [1, 0.08] });
  const talkScale = talk.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.25] });
  const rotation = wiggle.interpolate({
    inputRange: [0, 1],
    outputRange: mood === 'dance' ? ['-5deg', '5deg'] : mood === 'wave' || mood === 'greeting' || mood === 'teach' || mood === 'listening' ? ['-2deg', '2deg'] : ['0deg', '0deg'],
  });
  return (
    <Animated.View style={[styles.mascot, { width: size, height: size, transform: [{ translateY: breathY }, { translateY: rewardY }, { scale: rewardScale }, { rotate: rotation }] }]} accessibilityLabel={`Lango mascot ${mood}`}>
      <View style={styles.vectorLayer}><Svg width="100%" height="100%" viewBox="0 0 240 210"><Ellipse cx="118" cy="193" rx="83" ry="9" fill="#142E24" opacity=".1" /><Path d="M77 157 C43 180 11 164 15 137 C18 115 41 109 55 122 C67 133 61 151 47 151 C36 151 31 142 35 134" fill="none" stroke="#153F36" strokeWidth="16" strokeLinecap="round" /><Path d="M77 157 C43 180 11 164 15 137 C18 115 41 109 55 122 C67 133 61 151 47 151 C36 151 31 142 35 134" fill="none" stroke="#80B18C" strokeWidth="11" strokeLinecap="round" /><Path d="M74 112 C88 96 113 96 137 108 C164 121 180 148 167 169 C153 191 93 191 72 169 C59 155 59 129 74 112Z" fill="#75A985" stroke="#153F36" strokeWidth="2.5" /><Path d="M99 179 C82 166 84 142 99 130 C115 117 142 120 155 139 C166 159 149 181 129 184Z" fill="#DAE9A8" /><Path d="M81 167 C68 177 66 187 72 192 H103 Q113 189 103 178 L95 171Z" fill="#54886B" stroke="#153F36" strokeWidth="2.3" /><Path d="M141 172 C132 184 138 193 151 193 H176 Q185 189 172 179 L161 173Z" fill="#54886B" stroke="#153F36" strokeWidth="2.3" /></Svg></View>
      <Animated.View style={[styles.vectorLayer, { transform: [{ rotate: rotation }] }]}><Svg width="100%" height="100%" viewBox="0 0 240 210"><Path d="M157 130 C177 120 184 107 182 93" fill="none" stroke="#153F36" strokeWidth="13" strokeLinecap="round" /><Path d="M157 130 C177 120 184 107 182 93" fill="none" stroke="#8DB891" strokeWidth="9" strokeLinecap="round" /><Path d="M182 93 Q177 88 176 81 M183 93 Q188 87 187 80 M183 95 L191 90" fill="none" stroke="#153F36" strokeWidth="2.4" strokeLinecap="round" /></Svg></Animated.View>
      <Animated.View style={[styles.vectorLayer, { transform: [{ rotate: mood === 'think' ? '-4deg' : '0deg' }] }]}><Svg width="100%" height="100%" viewBox="0 0 240 210"><Path d="M62 103 C42 87 41 54 65 31 C88 8 123 3 154 17 C173 25 180 39 184 56 C191 64 207 67 214 77 C226 93 214 108 196 113 C185 116 174 117 164 115 C140 133 88 128 62 103Z" fill="#9CC394" stroke="#153F36" strokeWidth="2.7" strokeLinejoin="round" /><Path d="M47 67 C46 45 64 26 89 17 C114 7 138 11 154 20 C126 16 110 24 99 36 C88 47 80 63 70 70 Q57 78 47 67Z" fill="#C4D9A7" /><Path d="M63 103 C94 119 138 117 163 102 Q195 113 214 96 Q215 105 196 113 Q184 118 164 115 C140 133 88 128 63 103Z" fill="#7CA985" /><Path d="M131 35 Q148 27 160 35" fill="none" stroke="#315D48" strokeWidth="2.5" strokeLinecap="round" /><Circle cx="207" cy="82" r="2.2" fill="#315B47" /><Ellipse cx="184" cy="93" rx="7" ry="3.7" fill="#E6B098" /><Path d="M190 97 Q201 104 210 97" fill="none" stroke="#234B3A" strokeWidth="2.5" strokeLinecap="round" /></Svg></Animated.View>
      <Animated.View style={[styles.vectorLayer, { transform: [{ scaleY: blinkScale }] }]}><Svg width="100%" height="100%" viewBox="0 0 240 210"><Ellipse cx="113" cy="60" rx="21" ry="25" fill="#D9E8B6" stroke="#153F36" strokeWidth="2" /><Ellipse cx="117" cy="60" rx="13" ry="17" fill="#FCFBE9" stroke="#153F36" strokeWidth="1.3" /><Ellipse cx="121" cy="60" rx="7" ry="11" fill="#203D33" /><Circle cx="124" cy="55" r="3.5" fill="#FFFFFF" /><Ellipse cx="156" cy="60" rx="21" ry="25" fill="#D9E8B6" stroke="#153F36" strokeWidth="2" /><Ellipse cx="160" cy="60" rx="13" ry="17" fill="#FCFBE9" stroke="#153F36" strokeWidth="1.3" /><Ellipse cx="164" cy="60" rx="7" ry="11" fill="#203D33" /><Circle cx="167" cy="55" r="3.5" fill="#FFFFFF" /></Svg></Animated.View>
      {mood === 'talk' || mood === 'speaking' ? <Animated.View style={[styles.vectorLayer, { transform: [{ scaleY: talkScale }] }]}><Svg width="100%" height="100%" viewBox="0 0 240 210"><Ellipse cx="200" cy="99" rx="8" ry="4" fill="#315B47" /></Svg></Animated.View> : null}
    </Animated.View>
  );
}

export function LearningWorldArt({ accent = '#3D8D74' }: { accent?: string }) {
  return (
    <Svg width="100%" height="180" viewBox="0 0 360 180" preserveAspectRatio="none">
      <Path d="M0 142c52-28 84-33 125-10 47 26 61-19 101-17 50 3 67 28 134-4v69H0z" fill="#E2F0D8" />
      <Path d="M0 153c54-35 86-40 128-16 40 23 64-20 101-18 52 3 71 32 131 1" fill="none" stroke="#C6DCC6" strokeWidth="18" strokeLinecap="round" />
      <Path d="M0 153c54-35 86-40 128-16 40 23 64-20 101-18 52 3 71 32 131 1" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="7 9" strokeLinecap="round" />
      <G opacity="0.95">
        <Circle cx="42" cy="70" r="24" fill="#B8DDB0" /><Circle cx="42" cy="60" r="18" fill="#91C99B" /><Rect x="39" y="91" width="6" height="16" rx="3" fill="#A77D4A" />
        <Circle cx="315" cy="65" r="23" fill="#B8DDB0" /><Circle cx="315" cy="55" r="17" fill="#91C99B" /><Rect x="312" y="87" width="6" height="16" rx="3" fill="#A77D4A" />
        <Path d="M180 28l8 17 19 2-14 13 4 19-17-9-17 9 4-19-14-13 19-2z" fill="#F7C948" />
      </G>
      <Path d="M0 142c52-28 84-33 125-10 47 26 61-19 101-17 50 3 67 28 134-4" fill="none" stroke={accent} strokeWidth="2" opacity="0.15" />
    </Svg>
  );
}

export type LearningEnvironment = 'general' | 'business' | 'medical' | 'software' | 'cybersecurity' | 'tourism' | 'academic';

/** A local, compact scene for each learning world. The same path stays consistent while the environment changes. */
export function LearningEnvironmentArt({ environment = 'general' }: { environment?: LearningEnvironment | string }) {
  const palette: Record<LearningEnvironment, { sky: string; ground: string; accent: string }> = {
    general: { sky: '#E7F4E8', ground: '#B9DDAA', accent: '#3D8D74' },
    business: { sky: '#E8EEF8', ground: '#B5C9E6', accent: '#456BA8' },
    medical: { sky: '#E8F7F5', ground: '#B9E5DC', accent: '#2F9C95' },
    software: { sky: '#EEE9FA', ground: '#C9BDE9', accent: '#7656B8' },
    cybersecurity: { sky: '#E8EDF1', ground: '#B5C4CD', accent: '#355B6E' },
    tourism: { sky: '#FFF2D9', ground: '#F4D18B', accent: '#D28B32' },
    academic: { sky: '#F2EDE2', ground: '#D8C7A2', accent: '#8C6B3E' },
  };
  const colors = palette[environment as LearningEnvironment] ?? palette.general;
  return <Svg width="100%" height="112" viewBox="0 0 360 112" accessibilityLabel={`${environment} learning environment illustration`}>
    <Rect width="360" height="112" rx="22" fill={colors.sky} />
    <Circle cx="300" cy="25" r="15" fill="#F7C948" opacity="0.9" />
    <Path d="M0 84c55-27 91-26 131-7 48 23 77-19 120-12 41 6 65 18 109-4v51H0z" fill={colors.ground} />
    {environment === 'general' ? <><Circle cx="48" cy="61" r="17" fill="#88BE78" /><Rect x="45" y="75" width="6" height="20" rx="3" fill="#9A7045" /><Path d="M178 74c20-22 42-22 62 0" fill="none" stroke={colors.accent} strokeWidth="5" strokeLinecap="round" /></> : null}
    {environment === 'business' ? <><Rect x="42" y="47" width="72" height="43" rx="5" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /><Path d="M52 59h52M52 70h38" stroke={colors.accent} strokeWidth="4" strokeLinecap="round" /><Rect x="188" y="53" width="92" height="25" rx="8" fill={colors.accent} opacity="0.85" /></> : null}
    {environment === 'medical' ? <><Rect x="42" y="43" width="76" height="46" rx="7" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /><Path d="M80 53v25M67 65h26" stroke={colors.accent} strokeWidth="7" strokeLinecap="round" /><Path d="M190 82c0-25 22-38 44-20v25" fill="none" stroke={colors.accent} strokeWidth="6" strokeLinecap="round" /></> : null}
    {environment === 'software' ? <><Rect x="40" y="37" width="98" height="60" rx="8" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /><Path d="M56 55l10 8-10 8M75 74h31" stroke={colors.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><Circle cx="238" cy="65" r="25" fill={colors.accent} opacity="0.2" /><Path d="M226 65h24M238 53v24" stroke={colors.accent} strokeWidth="4" strokeLinecap="round" /></> : null}
    {environment === 'cybersecurity' ? <><Path d="M80 33l34 13v24c0 16-15 25-34 30-19-5-34-14-34-30V46z" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /><Path d="M80 54v23M68 66h24" stroke={colors.accent} strokeWidth="5" strokeLinecap="round" /><Circle cx="238" cy="64" r="20" fill={colors.accent} opacity="0.25" /></> : null}
    {environment === 'tourism' ? <><Path d="M38 82l30-35 30 35z" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /><Rect x="58" y="69" width="20" height="13" fill={colors.accent} opacity="0.8" /><Path d="M190 83h88" stroke={colors.accent} strokeWidth="5" strokeLinecap="round" /><Circle cx="222" cy="69" r="13" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /></> : null}
    {environment === 'academic' ? <><Rect x="43" y="52" width="75" height="36" rx="4" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /><Path d="M52 64h57M52 74h42" stroke={colors.accent} strokeWidth="4" strokeLinecap="round" /><Path d="M190 84l32-36 32 36z" fill="#FFFFFF" stroke={colors.accent} strokeWidth="3" /></> : null}
  </Svg>;
}

export const EDUCATIONAL_ILLUSTRATIONS = [
  'greeting', 'introductions', 'daily-routine', 'cafe', 'shopping',
  'directions', 'home', 'weather', 'travel', 'hotel',
  'meeting', 'email', 'presentation', 'code', 'security', 'grammar',
  'clinic', 'medicine', 'research', 'listening', 'speaking',
] as const;
export type EducationalIllustration = (typeof EDUCATIONAL_ILLUSTRATIONS)[number];

/** Twenty small, purposeful local illustrations used as lesson vocabulary anchors. */
export function EducationalIllustrationArt({ variant, size = 112 }: { variant: EducationalIllustration; size?: number }) {
  const index = EDUCATIONAL_ILLUSTRATIONS.indexOf(variant);
  const palettes = [
    ['#E4F4E9', '#3D8D74'], ['#E8F0FB', '#456BA8'], ['#FFF1D8', '#D28B32'], ['#EAF7F5', '#2F9C95'],
    ['#F3EAFB', '#7656B8'], ['#E8F1F4', '#355B6E'],
  ];
  const [background, accent] = palettes[index % palettes.length];
  return <Svg width={size} height={size} viewBox="0 0 112 112" accessibilityLabel={`${variant} educational illustration`}>
    <Rect width="112" height="112" rx="28" fill={background} />
    <Circle cx="88" cy="23" r="10" fill="#F7C948" opacity="0.85" />
    <Path d="M10 88c18-15 33-15 47-5 16 11 27-7 45-4v33H10z" fill={accent} opacity="0.16" />
    {index % 5 === 0 ? <><Path d="M25 43h44a12 12 0 0112 12v4a12 12 0 01-12 12H49l-12 10 2-10H25a12 12 0 01-12-12v-4a12 12 0 0112-12z" fill="#FFFFFF" stroke={accent} strokeWidth="3" /><Circle cx="35" cy="57" r="3" fill={accent} /><Circle cx="48" cy="57" r="3" fill={accent} /><Circle cx="61" cy="57" r="3" fill={accent} /></> : null}
    {index % 5 === 1 ? <><Rect x="23" y="31" width="57" height="52" rx="6" fill="#FFFFFF" stroke={accent} strokeWidth="3" /><Path d="M51 32v51M31 45h12M59 45h12M31 58h12M59 58h12" stroke={accent} strokeWidth="4" strokeLinecap="round" /></> : null}
    {index % 5 === 2 ? <><Path d="M31 45h45v27a10 10 0 01-10 10H41a10 10 0 01-10-10z" fill="#FFFFFF" stroke={accent} strokeWidth="3" /><Path d="M76 52h9a10 10 0 010 20h-9" fill="none" stroke={accent} strokeWidth="4" /><Path d="M39 39c-5-7 4-9 0-15M53 39c-5-7 4-9 0-15" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" /></> : null}
    {index % 5 === 3 ? <><Circle cx="54" cy="57" r="25" fill="#FFFFFF" stroke={accent} strokeWidth="3" /><Path d="M29 54v12M79 54v12M29 60c-14 0-14 17 0 17M79 60c14 0 14 17 0 17" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" /><Path d="M45 55h18M45 66h18" stroke={accent} strokeWidth="4" strokeLinecap="round" /></> : null}
    {index % 5 === 4 ? <><Path d="M20 64l33-27 39 27-39 14z" fill="#FFFFFF" stroke={accent} strokeWidth="3" /><Path d="M53 77v16M38 77v13M68 77v13" stroke={accent} strokeWidth="4" strokeLinecap="round" /><Circle cx="53" cy="61" r="5" fill={accent} /></> : null}
  </Svg>;
}

export function TreasureChest({ open = false, size = 56 }: { open?: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <Rect x="12" y="35" width="56" height="34" rx="7" fill="#EAA82F" />
      <Path d={open ? 'M12 35c5-19 51-19 56 0z' : 'M12 35h56v12H12z'} fill="#F7C948" />
      <Path d="M18 50h44v13H18z" fill="#B97828" />
      <Rect x="35" y="45" width="10" height="15" rx="3" fill="#7B5524" />
      <Circle cx="40" cy="51" r="3" fill="#F7C948" />
      {open ? <Path d="M30 19l10-9 10 9" fill="none" stroke="#F7C948" strokeWidth="5" strokeLinecap="round" /> : null}
    </Svg>
  );
}

const styles = StyleSheet.create({ mascot: { alignItems: 'center', justifyContent: 'center', position: 'relative' }, vectorLayer: StyleSheet.absoluteFill });
