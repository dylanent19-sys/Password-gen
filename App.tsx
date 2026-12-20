import React, { useMemo, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Crypto from 'expo-crypto';
import * as Clipboard from 'expo-clipboard';

const SETS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
};
const AMBIGUOUS = 'O0Il1';

type CharacterOption = keyof typeof SETS;

async function secureIndex(max: number): Promise<number> {
  if (max <= 0 || max > 256) throw new Error('Invalid random range');
  const limit = Math.floor(256 / max) * max;
  let value = 0;
  do {
    value = (await Crypto.getRandomBytesAsync(1))[0];
  } while (value >= limit);
  return value % max;
}

async function makePassword(length: number, selected: CharacterOption[], excludeAmbiguous: boolean): Promise<string> {
  let pools = selected.map((key) => {
    const pool = SETS[key];
    return excludeAmbiguous ? [...pool].filter((char) => !AMBIGUOUS.includes(char)).join('') : pool;
  }).filter(Boolean);

  if (!pools.length) throw new Error('Choose at least one character type.');
  if (length < pools.length) throw new Error('Password length must be at least the number of selected character types.');

  const all = pools.join('');
  const chars: string[] = [];\n  for (const pool of pools) chars.push(pool[await secureIndex(pool.length)]);
  while (chars.length < length) chars.push(all[await secureIndex(all.length)]);

  // Secure Fisher–Yates shuffle prevents character categories appearing in a fixed order.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = await secureIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function strengthFor(length: number, count: number) {
  const score = (length >= 16 ? 2 : length >= 12 ? 1 : 0) + (count >= 4 ? 2 : count >= 3 ? 1 : 0);
  if (score >= 4) return { label: 'Very strong', color: '#4ADE80', bars: 4 };
  if (score >= 3) return { label: 'Strong', color: '#A3E635', bars: 3 };
  if (score >= 2) return { label: 'Fair', color: '#FBBF24', bars: 2 };
  return { label: 'Weak', color: '#FB7185', bars: 1 };
}

export default function App() {
  const [length, setLength] = useState(16);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);

  const selected: CharacterOption[] = [
    ...(uppercase ? ['uppercase' as const] : []),
    ...(lowercase ? ['lowercase' as const] : []),
    ...(numbers ? ['numbers' as const] : []),
    ...(symbols ? ['symbols' as const] : []),
  ];
  const strength = useMemo(() => strengthFor(length, selected.length), [length, selected.length]);

  const generate = async () => {
    if (!selected.length) {
      Alert.alert('Choose characters', 'Turn on at least one character type.');
      return;
    }
    if (length < selected.length) {
      Alert.alert('Length too short', 'Increase the length so every selected character type can be included.');
      return;
    }
    try {
      setPassword(await makePassword(length, selected, excludeAmbiguous));
      setCopied(false);
    } catch {
      Alert.alert('Could not generate', 'Please try again.');
    }
  };

  const copy = async () => {
    if (!password) {
      Alert.alert('Nothing to copy', 'Generate a password first.');
      return;
    }
    await Clipboard.setStringAsync(password, { android: { isSensitive: true } });
    setCopied(true);
  };

  const Option = ({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) => (
    <View style={styles.optionRow}>
      <Text style={styles.optionLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#293247', true: '#315EEB' }}
        thumbColor={value ? '#FFFFFF' : '#AAB3C5'}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#090D18" />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.logo}><Text style={styles.logoText}>✳</Text></View>
          <Text style={styles.eyebrow}>PRIVATE BY DESIGN</Text>
          <Text style={styles.title}>Password{ '\n' }Generator</Text>
          <Text style={styles.subtitle}>Create strong passwords. Keep your accounts safer.</Text>
        </View>

        <View style={styles.passwordCard}>
          <View style={styles.cardTop}>
            <Text style={styles.cardLabel}>YOUR PASSWORD</Text>
            <View style={styles.secureBadge}><View style={styles.secureDot} /><Text style={styles.secureText}>ON-DEVICE</Text></View>
          </View>
          <Text selectable style={styles.passwordText}>{password || 'Tap generate to begin'}</Text>
          {password ? (
            <View style={styles.strengthWrap}>
              <View style={styles.strengthBars}>
                {[0, 1, 2, 3].map((bar) => <View key={bar} style={[styles.strengthBar, { backgroundColor: bar < strength.bars ? strength.color : '#273147' }]} />)}
              </View>
              <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
            </View>
          ) : <Text style={styles.hint}>Your password is generated locally and never uploaded.</Text>}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.copyButton} onPress={copy} accessibilityRole="button">
              <Text style={styles.copyButtonText}>{copied ? '✓ Copied' : 'Copy password'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.refreshButton} onPress={generate} accessibilityRole="button" accessibilityLabel="Generate another password">
              <Text style={styles.refreshText}>↻</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Password length</Text>
            <Text style={styles.lengthValue}>{length}</Text>
          </View>
          <View style={styles.lengthControls}>
            <TouchableOpacity style={styles.stepButton} onPress={() => setLength((v) => Math.max(4, v - 1))}><Text style={styles.stepText}>−</Text></TouchableOpacity>
            <View style={styles.lengthTrack}><View style={[styles.lengthFill, { width: `${((length - 4) / 60) * 100}%` }]} /></View>
            <TouchableOpacity style={styles.stepButton} onPress={() => setLength((v) => Math.min(64, v + 1))}><Text style={styles.stepText}>+</Text></TouchableOpacity>
          </View>
          <Text style={styles.helper}>Choose between 4 and 64 characters</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Character types</Text>
          <Text style={styles.sectionDescription}>Choose what goes into your password.</Text>
          <Option label="Uppercase letters  (A–Z)" value={uppercase} onChange={setUppercase} />
          <Option label="Lowercase letters  (a–z)" value={lowercase} onChange={setLowercase} />
          <Option label="Numbers  (0–9)" value={numbers} onChange={setNumbers} />
          <Option label="Symbols  (!@#$…)" value={symbols} onChange={setSymbols} />
          <View style={styles.optionDivider} />
          <Option label="Exclude confusing characters" value={excludeAmbiguous} onChange={setExcludeAmbiguous} />
          <Text style={styles.helper}>Removes O, 0, I, l and 1 from the character pool.</Text>
        </View>

        <TouchableOpacity style={styles.generateButton} onPress={generate} accessibilityRole="button">
          <Text style={styles.generateText}>Generate secure password  →</Text>
        </TouchableOpacity>
        <Text style={styles.footer}>NO ACCOUNT NEEDED  ·  WORKS OFFLINE  ·  YOUR DATA STAYS YOURS</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#090D18' },
  page: { padding: 22, paddingBottom: 40 },
  header: { alignItems: 'center', paddingTop: 18, paddingBottom: 25 },
  logo: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#17264A', alignItems: 'center', justifyContent: 'center', marginBottom: 14, borderWidth: 1, borderColor: '#29447E' },
  logoText: { color: '#82A5FF', fontSize: 28, fontWeight: '700' },
  eyebrow: { color: '#7F9BE0', fontSize: 10, letterSpacing: 2.4, fontWeight: '800', marginBottom: 10 },
  title: { color: '#F4F6FC', fontSize: 34, lineHeight: 38, fontWeight: '800', textAlign: 'center', letterSpacing: -1 },
  subtitle: { color: '#929DB2', fontSize: 13, marginTop: 10, textAlign: 'center' },
  passwordCard: { backgroundColor: '#111A2B', borderRadius: 22, borderWidth: 1, borderColor: '#24324B', padding: 18, marginBottom: 18 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLabel: { color: '#8997B1', fontSize: 10, fontWeight: '800', letterSpacing: 1.6 },
  secureBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#102D2B', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  secureDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80', marginRight: 6 },
  secureText: { color: '#76DCA0', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  passwordText: { color: '#F6F8FF', fontSize: 19, lineHeight: 28, fontWeight: '700', textAlign: 'center', marginVertical: 23, minHeight: 28 },
  hint: { color: '#7D8AA2', fontSize: 11, textAlign: 'center', marginBottom: 15 },
  strengthWrap: { flexDirection: 'row', alignItems: 'center', marginBottom: 17 },
  strengthBars: { flex: 1, flexDirection: 'row', gap: 5, marginRight: 12 },
  strengthBar: { height: 4, flex: 1, borderRadius: 5 },
  strengthLabel: { fontSize: 11, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10 },
  copyButton: { flex: 1, height: 48, borderRadius: 13, backgroundColor: '#1C315F', alignItems: 'center', justifyContent: 'center' },
  copyButtonText: { color: '#BFD0FF', fontWeight: '700', fontSize: 13 },
  refreshButton: { width: 48, height: 48, borderRadius: 13, backgroundColor: '#202B40', alignItems: 'center', justifyContent: 'center' },
  refreshText: { color: '#DCE5F8', fontSize: 25 },
  section: { backgroundColor: '#111A2B', borderWidth: 1, borderColor: '#202D43', borderRadius: 19, padding: 17, marginBottom: 15 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: '#F0F3FA', fontSize: 15, fontWeight: '700' },
  sectionDescription: { color: '#8390A8', fontSize: 11, marginTop: 5, marginBottom: 9 },
  lengthValue: { color: '#8DAAFF', fontSize: 23, fontWeight: '800' },
  lengthControls: { flexDirection: 'row', alignItems: 'center', gap: 13, marginTop: 14 },
  stepButton: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#202E49', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#C5D4FF', fontSize: 23, fontWeight: '500' },
  lengthTrack: { flex: 1, height: 5, borderRadius: 5, backgroundColor: '#29364D', overflow: 'hidden' },
  lengthFill: { height: 5, borderRadius: 5, backgroundColor: '#648AFF' },
  helper: { color: '#78869F', fontSize: 10, marginTop: 9 },
  optionRow: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#202C40' },
  optionLabel: { color: '#D8DFEC', fontSize: 12, flex: 1, paddingRight: 12 },
  optionDivider: { height: 1, backgroundColor: '#334057', marginTop: 7 },
  generateButton: { height: 55, borderRadius: 16, backgroundColor: '#5278F5', alignItems: 'center', justifyContent: 'center', marginTop: 2, shadowColor: '#315EEB', shadowOpacity: 0.28, shadowRadius: 12, elevation: 5 },
  generateText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  footer: { color: '#56637B', fontSize: 8, letterSpacing: 1.1, textAlign: 'center', marginTop: 22 },
});
