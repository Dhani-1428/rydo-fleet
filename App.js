import React, { useEffect, useRef } from 'react';
import { AppState, BackHandler, KeyboardAvoidingView, Linking, Platform, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import html from './src/appHtml';
import sounds from './src/sounds';

const BASE = 'https://rydo.local/';

// Google TTS for languages phones often lack (Urdu / Punjabi).
function ttsUrl(lang, text) {
  const tl = (lang || 'en').split('-')[0].toLowerCase();
  return `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${tl}&q=${encodeURIComponent(text)}`;
}

// Native audio and haptics. The screens ask for them through postMessage.
function useDeviceFeedback() {
  const players = useRef({});
  const loop = useRef(null);
  const tts = useRef(null);
  const get = (name) => {
    if (!sounds[name]) return null;
    if (!players.current[name]) players.current[name] = createAudioPlayer(sounds[name]);
    return players.current[name];
  };
  const start = (name, repeat) => {
    const p = get(name);
    if (!p) return;
    p.loop = repeat;
    p.seekTo(0);
    p.play();
  };
  const stopTts = () => {
    try { tts.current?.pause(); } catch (_) {}
    try { tts.current?.remove(); } catch (_) {}
    tts.current = null;
  };
  const speakOnline = (lang, text) => {
    stopTts();
    try {
      const player = createAudioPlayer({ uri: ttsUrl(lang, text) });
      tts.current = player;
      player.play();
    } catch (error) {
      console.warn('Online TTS failed', error);
    }
  };
  const speak = async (text, language) => {
    Speech.stop();
    stopTts();
    const lang = language || 'en-GB';
    const short = lang.split('-')[0].toLowerCase();
    // Device TTS usually has no Urdu/Punjabi — use online audio.
    if (short === 'ur' || short === 'pa') {
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        const match = voices.find((v) => (v.language || '').replace('_', '-').toLowerCase() === lang.toLowerCase())
          || voices.find((v) => (v.language || '').toLowerCase().startsWith(short));
        if (match) {
          Speech.speak(text, { language: match.language, voice: match.identifier, rate: 0.95, onError: () => speakOnline(short, text) });
          return;
        }
      } catch (_) {}
      speakOnline(short, text);
      return;
    }
    Speech.speak(text, { language: lang, rate: 0.95, onError: () => speakOnline(short, text) });
  };
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    Object.keys(sounds).forEach(get);
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        Object.values(players.current).forEach((p) => p.pause());
        stopTts();
        Speech.stop();
      } else if (loop.current) start(loop.current, true);
    });
    return () => {
      sub.remove();
      stopTts();
      Speech.stop();
      Object.values(players.current).forEach((p) => p.remove());
      players.current = {};
    };
  }, []);
  return (msg) => {
    try {
      if (msg.play) start(msg.play, false);
      if (msg.loop) { loop.current = msg.loop; start(msg.loop, true); }
      if (msg.say) speak(msg.say, msg.lang);
      if (msg.stop) { loop.current = null; get(msg.stop)?.pause(); }
      if (msg.haptic === 'strong') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      else if (msg.haptic) Haptics.impactAsync(msg.haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } catch (error) {
      console.warn('Feedback failed', error);
    }
  };
}

function Screen() {
  const web = useRef(null);
  const insets = useSafeAreaInsets();
  const feedback = useDeviceFeedback();
  const [bar, setBar] = React.useState('light');
  const insetScript = `window.RYDO_INSETS={t:${Math.round(insets.top)},b:${Math.round(insets.bottom)}};window.rydoInsets&&window.rydoInsets(${Math.round(insets.top)},${Math.round(insets.bottom)});true;`;

  useEffect(() => { web.current?.injectJavaScript(insetScript); }, [insetScript]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript('window.rydoBack&&window.rydoBack();true;');
      return true;
    });
    return () => sub.remove();
  }, []);

  const onMessage = (event) => {
    let msg;
    try { msg = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (msg.bar) setBar(msg.bar);
    else if (msg.exit) BackHandler.exitApp();
    else feedback(msg);
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <StatusBar style={bar} />
      <WebView
        ref={web}
        style={styles.fill}
        source={{ html, baseUrl: BASE }}
        originWhitelist={['*']}
        injectedJavaScriptBeforeContentLoaded={insetScript}
        onLoadEnd={() => web.current?.injectJavaScript(insetScript)}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        bounces={false}
        scrollEnabled={false}
        overScrollMode="never"
        textZoom={100}
        setSupportMultipleWindows={false}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        onContentProcessDidTerminate={() => web.current?.reload()}
        onShouldStartLoadWithRequest={(request) => {
          if (request.url.startsWith(BASE) || request.url.startsWith('about:')) return true;
          Linking.openURL(request.url).catch(() => {});
          return false;
        }}
      />
    </KeyboardAvoidingView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <Screen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: '#04060f' } });
