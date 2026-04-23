/**
 * MR Natação – App Marcela Rayane
 * React Native + Expo SDK 54
 * Offline-first | Dark/Light theme | Blue palette
 */

import React, {
  createContext, useContext, useState, useEffect, useCallback, useRef
} from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, TextInput, Switch,
  StyleSheet, SafeAreaView, StatusBar, Animated, Modal,
  ActivityIndicator, Alert, FlatList, Dimensions, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const API_BASE = 'http://localhost:3001'; // troque pelo IP da sua máquina em produção

// ─── TYPES ───────────────────────────────────────────────────────────────────

type Role = 'student' | 'teacher';
type ThemeMode = 'dark' | 'light';

interface Exercise {
  id: string; name: string; sets: string; reps: string; rest: string; notes: string;
}
interface Workout {
  id: string; title: string; level: string; duration: string;
  category: string; assignedTo: string; exercises: Exercise[];
}
interface Stretching {
  id: string; type: 'pre' | 'post'; title: string; duration: number;
  description: string; instructions: string;
}
interface Student {
  id: string; name: string; email: string; level: string; avatar: string;
}
interface ClassItem {
  id: string; title: string; date: string; time: string; spots: number;
}
interface PresenceSummary {
  classId: string; classTitle: string; time: string;
  confirmedCount: number; confirmedStudents: { id: string; name: string; avatar: string }[];
}

// ─── THEME ───────────────────────────────────────────────────────────────────

const COLORS = {
  dark: {
    bg: '#060F1E',
    surface: '#0D1F35',
    card: '#112540',
    border: '#1A3A5C',
    primary: '#00B4D8',
    primaryDark: '#0077A8',
    accent: '#48CAE4',
    text: '#E8F4FD',
    textSecondary: '#7FB3D3',
    textMuted: '#4A7FA5',
    success: '#22D3A5',
    warning: '#F4A261',
    error: '#E63946',
    tag: '#0D2E4A',
  },
  light: {
    bg: '#F0F8FF',
    surface: '#FFFFFF',
    card: '#E8F4FD',
    border: '#B8D9F0',
    primary: '#0077A8',
    primaryDark: '#005580',
    accent: '#00B4D8',
    text: '#0A1628',
    textSecondary: '#2C5F7A',
    textMuted: '#6B9AB8',
    success: '#0D9488',
    warning: '#D97706',
    error: '#DC2626',
    tag: '#D1EAF8',
  },
};

// ─── THEME CONTEXT ────────────────────────────────────────────────────────────

interface ThemeContextType {
  mode: ThemeMode; toggle: () => void; c: typeof COLORS.dark;
}
const ThemeContext = createContext<ThemeContextType>({
  mode: 'dark', toggle: () => {}, c: COLORS.dark,
});
const useTheme = () => useContext(ThemeContext);

function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');
  useEffect(() => {
    AsyncStorage.getItem('theme').then(v => { if (v) setMode(v as ThemeMode); });
  }, []);
  const toggle = useCallback(() => {
    setMode(m => {
      const next = m === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem('theme', next);
      return next;
    });
  }, []);
  return (
    <ThemeContext.Provider value={{ mode, toggle, c: COLORS[mode] }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── AUTH CONTEXT ─────────────────────────────────────────────────────────────

interface AuthContextType {
  role: Role | null; userId: string | null; userName: string | null;
  login: (role: Role, id: string, name: string) => void; logout: () => void;
}
const AuthContext = createContext<AuthContextType>({
  role: null, userId: null, userName: null, login: () => {}, logout: () => {},
});
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.multiGet(['role', 'userId', 'userName']).then(pairs => {
      const [r, u, n] = pairs.map(p => p[1]);
      if (r) { setRole(r as Role); setUserId(u); setUserName(n); }
    });
  }, []);
  const login = useCallback((r: Role, id: string, name: string) => {
    setRole(r); setUserId(id); setUserName(name);
    AsyncStorage.multiSet([['role', r], ['userId', id], ['userName', name]]);
  }, []);
  const logout = useCallback(() => {
    setRole(null); setUserId(null); setUserName(null);
    AsyncStorage.multiRemove(['role', 'userId', 'userName']);
  }, []);
  return <AuthContext.Provider value={{ role, userId, userName, login, logout }}>{children}</AuthContext.Provider>;
}

// ─── OFFLINE STORE ────────────────────────────────────────────────────────────

const CACHE_KEYS = { workouts: 'cache_workouts', stretchings: 'cache_stretchings', classes: 'cache_classes', students: 'cache_students' };

async function fetchWithCache<T>(endpoint: string, cacheKey: string): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('Network error');
    const data: T = await res.json();
    await AsyncStorage.setItem(cacheKey, JSON.stringify(data));
    return data;
  } catch {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as T;
    throw new Error('Offline e sem cache');
  }
}

async function postRequest<T>(endpoint: string, body: object): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  });
  return res.json();
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

/** Wave SVG decorativo no header */
function WaveHeader({ c }: { c: typeof COLORS.dark }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 180, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: -40, left: -30, right: -30, height: 220,
        backgroundColor: c.primary, borderRadius: 120, opacity: 0.12 }} />
      <View style={{ position: 'absolute', top: -20, left: -60, right: -10, height: 200,
        backgroundColor: c.accent, borderRadius: 100, opacity: 0.07 }} />
    </View>
  );
}

/** Logo MR inline */
function LogoMR({ c, size = 44 }: { c: typeof COLORS.dark; size?: number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size * 1.4, height: size * 1.4, borderRadius: size * 0.25,
        borderWidth: 2, borderColor: c.primary, alignItems: 'center', justifyContent: 'center',
        backgroundColor: c.surface }}>
        <Text style={{ fontSize: size * 0.55, fontWeight: '900', color: c.primary, letterSpacing: -1 }}>MR</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 }}>
        <View style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: c.primary }} />
        <Text style={{ fontSize: 8, color: c.textSecondary, letterSpacing: 2, fontWeight: '600' }}>NATAÇÃO</Text>
        <View style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: c.primary }} />
      </View>
    </View>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ backgroundColor: color + '22', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text style={{ fontSize: 11, color, fontWeight: '700', letterSpacing: 0.5 }}>{label}</Text>
    </View>
  );
}

function Pill({ label, active, onPress, c }: { label: string; active: boolean; onPress: () => void; c: typeof COLORS.dark }) {
  return (
    <TouchableOpacity onPress={onPress} style={{
      paddingHorizontal: 18, paddingVertical: 8, borderRadius: 24,
      backgroundColor: active ? c.primary : c.card,
      borderWidth: 1, borderColor: active ? c.primary : c.border,
      marginRight: 8,
    }}>
      <Text style={{ color: active ? '#fff' : c.textSecondary, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function Card({ children, style, c }: { children: React.ReactNode; style?: object; c: typeof COLORS.dark }) {
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: 16, padding: 16,
      borderWidth: 1, borderColor: c.border, marginBottom: 12 }, style]}>
      {children}
    </View>
  );
}

function Input({ label, value, onChangeText, placeholder, multiline, c, keyboardType }: {
  label?: string; value: string; onChangeText: (v: string) => void;
  placeholder?: string; multiline?: boolean; c: typeof COLORS.dark; keyboardType?: any;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label && <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 6, letterSpacing: 0.5 }}>{label.toUpperCase()}</Text>}
      <TextInput
        value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={c.textMuted} multiline={multiline} keyboardType={keyboardType}
        style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
          borderRadius: 12, padding: 14, color: c.text, fontSize: 15,
          minHeight: multiline ? 90 : undefined, textAlignVertical: multiline ? 'top' : undefined }}
      />
    </View>
  );
}

function EmptyState({ icon, text, c }: { icon: string; text: string; c: typeof COLORS.dark }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48 }}>
      <Text style={{ fontSize: 48, marginBottom: 12 }}>{icon}</Text>
      <Text style={{ color: c.textMuted, fontSize: 15, textAlign: 'center' }}>{text}</Text>
    </View>
  );
}

function Loader({ c }: { c: typeof COLORS.dark }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator color={c.primary} size="large" />
    </View>
  );
}

// ─── SCREENS ─────────────────────────────────────────────────────────────────

// ── LOGIN ──────────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }: { onLogin: (role: Role, id: string, name: string) => void }) {
  const { c, mode, toggle } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, tension: 60, friction: 9, useNativeDriver: true }).start();
  }, []);

  const enterAsStudent = () => onLogin('student', 'u1', 'Ana Beatriz');
  const enterAsTeacher = () => onLogin('teacher', 'teacher1', 'Prof. Marcela Rayane');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />
      <WaveHeader c={c} />

      <View style={{ position: 'absolute', top: 16, right: 16 }}>
        <TouchableOpacity onPress={toggle} style={{ padding: 10, borderRadius: 20,
          backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
          <Text style={{ fontSize: 18 }}>{mode === 'dark' ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
      </View>

      <Animated.View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 32,
        opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>

        <View style={{ alignItems: 'center', marginBottom: 52 }}>
          <LogoMR c={c} size={56} />
          <Text style={{ fontSize: 26, fontWeight: '800', color: c.text, marginTop: 20, letterSpacing: -0.5 }}>
            Marcela Rayane
          </Text>
          <Text style={{ fontSize: 14, color: c.textMuted, marginTop: 4, letterSpacing: 1 }}>
            @natacaocommarcela
          </Text>
        </View>

        <Text style={{ fontSize: 13, color: c.textMuted, textAlign: 'center', marginBottom: 24,
          letterSpacing: 1.5, fontWeight: '600' }}>ENTRAR COMO</Text>

        <TouchableOpacity onPress={enterAsStudent} style={{
          backgroundColor: c.primary, borderRadius: 16, padding: 18,
          alignItems: 'center', marginBottom: 14,
          shadowColor: c.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 16, elevation: 8,
        }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff', letterSpacing: 0.3 }}>🏊 Aluno</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={enterAsTeacher} style={{
          backgroundColor: c.card, borderRadius: 16, padding: 18,
          alignItems: 'center', borderWidth: 2, borderColor: c.primary,
        }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: c.primary, letterSpacing: 0.3 }}>👩‍🏫 Professor</Text>
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 36, gap: 8 }}>
          <View style={{ width: 30, height: 1, backgroundColor: c.border }} />
          <Text style={{ color: c.textMuted, fontSize: 11 }}>🔒 Acesso seguro e offline-first</Text>
          <View style={{ width: 30, height: 1, backgroundColor: c.border }} />
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

// ── WORKOUT LIST ───────────────────────────────────────────────────────────

function WorkoutCard({ workout, onPress, c }: { workout: Workout; onPress: () => void; c: typeof COLORS.dark }) {
  const levelColor = workout.level === 'Iniciante' ? c.success : workout.level === 'Intermediário' ? c.warning : c.error;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
      <Card c={c} style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ color: c.text, fontSize: 16, fontWeight: '700', marginBottom: 6 }}>{workout.title}</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Badge label={workout.level} color={levelColor} />
              <Badge label={workout.category} color={c.primary} />
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 22 }}>🏊</Text>
            <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 4 }}>{workout.duration}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 4 }}>
          <Text style={{ color: c.textMuted, fontSize: 12 }}>{workout.exercises?.length ?? 0} exercícios</Text>
          <Text style={{ color: c.border }}>•</Text>
          <Text style={{ color: c.primary, fontSize: 12, fontWeight: '600' }}>Ver detalhes →</Text>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

function WorkoutDetailModal({ workout, visible, onClose, c }: {
  workout: Workout | null; visible: boolean; onClose: () => void; c: typeof COLORS.dark;
}) {
  if (!workout) return null;
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderColor: c.border }}>
          <TouchableOpacity onPress={onClose} style={{ marginRight: 16, padding: 8 }}>
            <Text style={{ color: c.primary, fontSize: 16, fontWeight: '600' }}>← Voltar</Text>
          </TouchableOpacity>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', flex: 1 }}>{workout.title}</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
            <Badge label={workout.level} color={c.success} />
            <Badge label={workout.duration} color={c.primary} />
            <Badge label={workout.category} color={c.accent} />
          </View>
          {workout.exercises?.map((ex, i) => (
            <Card key={ex.id} c={c} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.primary + '22',
                  alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                  <Text style={{ color: c.primary, fontWeight: '700', fontSize: 13 }}>{i + 1}</Text>
                </View>
                <Text style={{ color: c.text, fontSize: 15, fontWeight: '700', flex: 1 }}>{ex.name}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 16, marginBottom: 6 }}>
                <View>
                  <Text style={{ color: c.textMuted, fontSize: 10, fontWeight: '600' }}>SÉRIES</Text>
                  <Text style={{ color: c.accent, fontSize: 16, fontWeight: '700' }}>{ex.sets}</Text>
                </View>
                <View>
                  <Text style={{ color: c.textMuted, fontSize: 10, fontWeight: '600' }}>DISTÂNCIA</Text>
                  <Text style={{ color: c.accent, fontSize: 16, fontWeight: '700' }}>{ex.reps}</Text>
                </View>
                {ex.rest ? (
                  <View>
                    <Text style={{ color: c.textMuted, fontSize: 10, fontWeight: '600' }}>DESCANSO</Text>
                    <Text style={{ color: c.warning, fontSize: 16, fontWeight: '700' }}>{ex.rest}</Text>
                  </View>
                ) : null}
              </View>
              {ex.notes ? (
                <View style={{ backgroundColor: c.tag, borderRadius: 8, padding: 10, marginTop: 4 }}>
                  <Text style={{ color: c.textSecondary, fontSize: 13 }}>💡 {ex.notes}</Text>
                </View>
              ) : null}
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// ── STUDENT SCREENS ────────────────────────────────────────────────────────

function StudentWorkoutsScreen({ c }: { c: typeof COLORS.dark }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Workout | null>(null);
  const [filter, setFilter] = useState('Todos');

  useEffect(() => {
    fetchWithCache<Workout[]>('/workouts', CACHE_KEYS.workouts)
      .then(setWorkouts).finally(() => setLoading(false));
  }, []);

  const levels = ['Todos', 'Iniciante', 'Intermediário', 'Avançado'];
  const filtered = filter === 'Todos' ? workouts : workouts.filter(w => w.level === filter);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={{ paddingHorizontal: 20, marginBottom: 8 }} contentContainerStyle={{ paddingRight: 20 }}>
        {levels.map(l => <Pill key={l} label={l} active={filter === l} onPress={() => setFilter(l)} c={c} />)}
      </ScrollView>
      {loading ? <Loader c={c} /> : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8 }}>
          {filtered.length === 0 ? <EmptyState icon="🏊" text="Nenhum treino encontrado" c={c} /> :
            filtered.map(w => <WorkoutCard key={w.id} workout={w} onPress={() => setSelected(w)} c={c} />)}
        </ScrollView>
      )}
      <WorkoutDetailModal workout={selected} visible={!!selected} onClose={() => setSelected(null)} c={c} />
    </View>
  );
}

function StudentStretchingScreen({ c }: { c: typeof COLORS.dark }) {
  const [stretchings, setStretchings] = useState<Stretching[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'pre' | 'post'>('pre');

  useEffect(() => {
    fetchWithCache<Stretching[]>('/stretchings', CACHE_KEYS.stretchings)
      .then(setStretchings).finally(() => setLoading(false));
  }, []);

  const list = stretchings.filter(s => s.type === tab);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', margin: 20, backgroundColor: c.card,
        borderRadius: 14, padding: 4, borderWidth: 1, borderColor: c.border }}>
        {(['pre', 'post'] as const).map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={{
            flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center',
            backgroundColor: tab === t ? c.primary : 'transparent',
          }}>
            <Text style={{ color: tab === t ? '#fff' : c.textSecondary, fontWeight: '700', fontSize: 14 }}>
              {t === 'pre' ? '⚡ Pré-treino' : '🧘 Pós-treino'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading ? <Loader c={c} /> : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
          {list.length === 0 ? <EmptyState icon="🧘" text="Nenhum alongamento cadastrado" c={c} /> :
            list.map(s => (
              <Card key={s.id} c={c}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ color: c.text, fontSize: 15, fontWeight: '700', flex: 1 }}>{s.title}</Text>
                  <View style={{ backgroundColor: c.primary + '22', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <Text style={{ color: c.primary, fontWeight: '700', fontSize: 12 }}>{s.duration}s</Text>
                  </View>
                </View>
                <Text style={{ color: c.textSecondary, fontSize: 13, marginBottom: 10 }}>{s.description}</Text>
                <View style={{ backgroundColor: c.tag, borderRadius: 10, padding: 12 }}>
                  <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '600', marginBottom: 4 }}>COMO FAZER</Text>
                  <Text style={{ color: c.text, fontSize: 13, lineHeight: 20 }}>{s.instructions}</Text>
                </View>
              </Card>
            ))}
        </ScrollView>
      )}
    </View>
  );
}

function StudentPresenceScreen({ c, userId }: { c: typeof COLORS.dark; userId: string }) {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const cls = await fetchWithCache<ClassItem[]>('/classes', CACHE_KEYS.classes);
      setClasses(cls);
      const presences = await fetch(`${API_BASE}/presences?studentId=${userId}`).then(r => r.json());
      setConfirmedIds(new Set(presences.map((p: any) => p.classId)));
    } catch {
      const cached = await AsyncStorage.getItem('my_presences_' + userId);
      if (cached) setConfirmedIds(new Set(JSON.parse(cached)));
    } finally { setLoading(false); }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const toggle = async (classId: string) => {
    setToggling(classId);
    try {
      const res = await postRequest<{ confirmed: boolean }>('/presences/toggle', { studentId: userId, classId });
      setConfirmedIds(prev => {
        const next = new Set(prev);
        res.confirmed ? next.add(classId) : next.delete(classId);
        AsyncStorage.setItem('my_presences_' + userId, JSON.stringify([...next]));
        return next;
      });
    } catch {
      Alert.alert('Sem conexão', 'Não foi possível confirmar. Tente quando estiver online.');
    } finally { setToggling(null); }
  };

  if (loading) return <Loader c={c} />;

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <View style={{ backgroundColor: c.card, borderRadius: 16, padding: 16, marginBottom: 20,
        borderWidth: 1, borderColor: c.primary + '44' }}>
        <Text style={{ color: c.primary, fontSize: 13, fontWeight: '700', marginBottom: 4 }}>📅 Aulas de Hoje</Text>
        <Text style={{ color: c.textMuted, fontSize: 12 }}>
          {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
      </View>
      {classes.length === 0 ? <EmptyState icon="📅" text="Nenhuma aula hoje" c={c} /> :
        classes.map(cls => {
          const confirmed = confirmedIds.has(cls.id);
          const busy = toggling === cls.id;
          return (
            <Card key={cls.id} c={c} style={{ borderColor: confirmed ? c.success + '66' : c.border }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{cls.title}</Text>
                  <Text style={{ color: c.textMuted, fontSize: 13, marginTop: 2 }}>🕐 {cls.time} · {cls.spots} vagas</Text>
                </View>
                <TouchableOpacity onPress={() => toggle(cls.id)} disabled={busy}
                  style={{
                    width: 52, height: 52, borderRadius: 26, borderWidth: 2,
                    borderColor: confirmed ? c.success : c.border,
                    backgroundColor: confirmed ? c.success + '22' : c.card,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                  {busy ? <ActivityIndicator size="small" color={c.primary} /> :
                    <Text style={{ fontSize: 22 }}>{confirmed ? '✅' : '⬜'}</Text>}
                </TouchableOpacity>
              </View>
              {confirmed && (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 6 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.success }} />
                  <Text style={{ color: c.success, fontSize: 12, fontWeight: '600' }}>Presença confirmada</Text>
                </View>
              )}
            </Card>
          );
        })}
    </ScrollView>
  );
}

// ── TEACHER SCREENS ────────────────────────────────────────────────────────

function TeacherWorkoutManager({ c }: { c: typeof COLORS.dark }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Workout | null>(null);
  const [form, setForm] = useState({ title: '', level: 'Iniciante', duration: '', category: 'Técnica' });

  const load = () => {
    fetchWithCache<Workout[]>('/workouts', CACHE_KEYS.workouts)
      .then(setWorkouts).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm({ title: '', level: 'Iniciante', duration: '', category: 'Técnica' }); setShowForm(true); };
  const openEdit = (w: Workout) => { setEditing(w); setForm({ title: w.title, level: w.level, duration: w.duration, category: w.category }); setShowForm(true); };

  const save = async () => {
    if (!form.title) return Alert.alert('Atenção', 'Informe o título do treino');
    try {
      if (editing) {
        await fetch(`${API_BASE}/workouts/${editing.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      } else {
        await postRequest('/workouts', { ...form, exercises: [], assignedTo: 'all' });
      }
      setShowForm(false); load();
    } catch { Alert.alert('Erro', 'Não foi possível salvar'); }
  };

  const remove = (id: string) => {
    Alert.alert('Excluir', 'Deseja excluir este treino?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        await fetch(`${API_BASE}/workouts/${id}`, { method: 'DELETE' }); load();
      }}
    ]);
  };

  if (loading) return <Loader c={c} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <TouchableOpacity onPress={openNew} style={{
          backgroundColor: c.primary, borderRadius: 14, padding: 14, flexDirection: 'row',
          alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <Text style={{ color: '#fff', fontSize: 20 }}>＋</Text>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Novo Treino</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
        {workouts.length === 0 ? <EmptyState icon="📋" text="Nenhum treino cadastrado" c={c} /> :
          workouts.map(w => (
            <Card key={w.id} c={c}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontSize: 15, fontWeight: '700', marginBottom: 6 }}>{w.title}</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Badge label={w.level} color={c.success} />
                    <Badge label={w.duration} color={c.primary} />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity onPress={() => openEdit(w)} style={{ padding: 8, backgroundColor: c.primary + '22', borderRadius: 10 }}>
                    <Text style={{ fontSize: 16 }}>✏️</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => remove(w.id)} style={{ padding: 8, backgroundColor: c.error + '22', borderRadius: 10 }}>
                    <Text style={{ fontSize: 16 }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))}
      </ScrollView>

      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderColor: c.border }}>
            <TouchableOpacity onPress={() => setShowForm(false)} style={{ marginRight: 16 }}>
              <Text style={{ color: c.primary, fontSize: 16, fontWeight: '600' }}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', flex: 1 }}>
              {editing ? 'Editar Treino' : 'Novo Treino'}
            </Text>
            <TouchableOpacity onPress={save}>
              <Text style={{ color: c.primary, fontSize: 16, fontWeight: '700' }}>Salvar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Input label="Título" value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))} placeholder="Ex: Treino A – Nado Livre" c={c} />
            <Input label="Duração" value={form.duration} onChangeText={v => setForm(f => ({ ...f, duration: v }))} placeholder="Ex: 45 min" c={c} />
            <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 }}>NÍVEL</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {['Iniciante', 'Intermediário', 'Avançado'].map(l => (
                <TouchableOpacity key={l} onPress={() => setForm(f => ({ ...f, level: l }))} style={{
                  flex: 1, padding: 10, borderRadius: 10, alignItems: 'center',
                  backgroundColor: form.level === l ? c.primary : c.card,
                  borderWidth: 1, borderColor: form.level === l ? c.primary : c.border,
                }}>
                  <Text style={{ color: form.level === l ? '#fff' : c.textSecondary, fontSize: 12, fontWeight: '600' }}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 }}>CATEGORIA</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {['Técnica', 'Resistência', 'Velocidade'].map(cat => (
                <TouchableOpacity key={cat} onPress={() => setForm(f => ({ ...f, category: cat }))} style={{
                  flex: 1, padding: 10, borderRadius: 10, alignItems: 'center',
                  backgroundColor: form.category === cat ? c.accent : c.card,
                  borderWidth: 1, borderColor: form.category === cat ? c.accent : c.border,
                }}>
                  <Text style={{ color: form.category === cat ? '#fff' : c.textSecondary, fontSize: 12, fontWeight: '600' }}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function TeacherPresenceDashboard({ c }: { c: typeof COLORS.dark }) {
  const [summary, setSummary] = useState<PresenceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetch(`${API_BASE}/presences/summary`).then(r => r.json());
      setSummary(data);
    } catch { Alert.alert('Erro', 'Sem conexão'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const total = summary.reduce((a, s) => a + s.confirmedCount, 0);

  if (loading) return <Loader c={c} />;

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
        <Card c={c} style={{ flex: 1, marginBottom: 0, alignItems: 'center' }}>
          <Text style={{ fontSize: 32, fontWeight: '800', color: c.primary }}>{total}</Text>
          <Text style={{ color: c.textMuted, fontSize: 12 }}>Confirmações</Text>
        </Card>
        <Card c={c} style={{ flex: 1, marginBottom: 0, alignItems: 'center' }}>
          <Text style={{ fontSize: 32, fontWeight: '800', color: c.success }}>{summary.length}</Text>
          <Text style={{ color: c.textMuted, fontSize: 12 }}>Turmas hoje</Text>
        </Card>
      </View>

      <TouchableOpacity onPress={load} style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 8, padding: 12, backgroundColor: c.card, borderRadius: 12,
        borderWidth: 1, borderColor: c.border, marginBottom: 20
      }}>
        <Text style={{ color: c.primary, fontWeight: '600' }}>🔄 Atualizar</Text>
      </TouchableOpacity>

      {summary.map(s => (
        <Card key={s.classId} c={c}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <View>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{s.classTitle}</Text>
              <Text style={{ color: c.textMuted, fontSize: 13 }}>🕐 {s.time}</Text>
            </View>
            <View style={{ backgroundColor: c.primary + '22', borderRadius: 20, width: 48, height: 48,
              alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: c.primary, fontSize: 18, fontWeight: '800' }}>{s.confirmedCount}</Text>
            </View>
          </View>
          {s.confirmedStudents.length > 0 ? (
            <View>
              <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '600', marginBottom: 8 }}>ALUNOS CONFIRMADOS</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {s.confirmedStudents.map(st => (
                  <View key={st.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6,
                    backgroundColor: c.tag, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.primary,
                      alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{st.avatar}</Text>
                    </View>
                    <Text style={{ color: c.text, fontSize: 12, fontWeight: '600' }}>{st.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <Text style={{ color: c.textMuted, fontSize: 13 }}>Nenhuma confirmação ainda</Text>
          )}
        </Card>
      ))}
    </ScrollView>
  );
}

function TeacherStretchingManager({ c }: { c: typeof COLORS.dark }) {
  const [stretchings, setStretchings] = useState<Stretching[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'pre' as 'pre' | 'post', duration: '', description: '', instructions: '' });

  const load = () => {
    fetchWithCache<Stretching[]>('/stretchings', CACHE_KEYS.stretchings)
      .then(setStretchings).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.title) return Alert.alert('Atenção', 'Informe o título');
    try {
      await postRequest('/stretchings', { ...form, duration: parseInt(form.duration) || 30 });
      setShowForm(false); load();
    } catch { Alert.alert('Erro', 'Não foi possível salvar'); }
  };

  const remove = (id: string) => {
    Alert.alert('Excluir', 'Excluir este alongamento?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        await fetch(`${API_BASE}/stretchings/${id}`, { method: 'DELETE' }); load();
      }}
    ]);
  };

  if (loading) return <Loader c={c} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <TouchableOpacity onPress={() => { setForm({ title: '', type: 'pre', duration: '', description: '', instructions: '' }); setShowForm(true); }}
          style={{ backgroundColor: c.accent, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>＋ Novo Alongamento</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}>
        {['pre', 'post'].map(type => (
          <View key={type}>
            <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1.5, marginBottom: 10 }}>
              {type === 'pre' ? '⚡ PRÉ-TREINO' : '🧘 PÓS-TREINO'}
            </Text>
            {stretchings.filter(s => s.type === type).map(s => (
              <Card key={s.id} c={c}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ color: c.text, fontSize: 14, fontWeight: '700', flex: 1 }}>{s.title}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <Text style={{ color: c.primary, fontWeight: '700' }}>{s.duration}s</Text>
                    <TouchableOpacity onPress={() => remove(s.id)} style={{ padding: 6, backgroundColor: c.error + '22', borderRadius: 8 }}>
                      <Text>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={{ color: c.textSecondary, fontSize: 12, marginTop: 6 }} numberOfLines={2}>{s.description}</Text>
              </Card>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderColor: c.border }}>
            <TouchableOpacity onPress={() => setShowForm(false)} style={{ marginRight: 16 }}>
              <Text style={{ color: c.primary, fontSize: 16, fontWeight: '600' }}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', flex: 1 }}>Novo Alongamento</Text>
            <TouchableOpacity onPress={save}>
              <Text style={{ color: c.primary, fontSize: 16, fontWeight: '700' }}>Salvar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            <Input label="Título" value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))} placeholder="Ex: Mobilidade de Ombros" c={c} />
            <Input label="Duração (segundos)" value={form.duration} onChangeText={v => setForm(f => ({ ...f, duration: v }))} placeholder="Ex: 45" c={c} keyboardType="number-pad" />
            <Text style={{ color: c.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 }}>TIPO</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {(['pre', 'post'] as const).map(t => (
                <TouchableOpacity key={t} onPress={() => setForm(f => ({ ...f, type: t }))} style={{
                  flex: 1, padding: 12, borderRadius: 10, alignItems: 'center',
                  backgroundColor: form.type === t ? c.primary : c.card,
                  borderWidth: 1, borderColor: form.type === t ? c.primary : c.border,
                }}>
                  <Text style={{ color: form.type === t ? '#fff' : c.textSecondary, fontWeight: '600' }}>
                    {t === 'pre' ? '⚡ Pré-treino' : '🧘 Pós-treino'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input label="Descrição" value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} placeholder="Descreva o objetivo do alongamento" c={c} multiline />
            <Input label="Instruções" value={form.instructions} onChangeText={v => setForm(f => ({ ...f, instructions: v }))} placeholder="Passo a passo de como executar" c={c} multiline />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

// ── STUDENT APP ────────────────────────────────────────────────────────────

const STUDENT_TABS = [
  { key: 'workouts', label: 'Treinos', icon: '🏊' },
  { key: 'stretching', label: 'Alongamentos', icon: '🧘' },
  { key: 'presence', label: 'Presença', icon: '✅' },
];

function StudentApp({ userId }: { userId: string }) {
  const { c, mode, toggle } = useTheme();
  const { logout, userName } = useAuth();
  const [tab, setTab] = useState('workouts');

  const renderScreen = () => {
    switch (tab) {
      case 'workouts': return <StudentWorkoutsScreen c={c} />;
      case 'stretching': return <StudentStretchingScreen c={c} />;
      case 'presence': return <StudentPresenceScreen c={c} userId={userId} />;
      default: return null;
    }
  };

  const current = STUDENT_TABS.find(t => t.key === tab);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />

      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14,
        borderBottomWidth: 1, borderColor: c.border }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 1 }}>MR NATAÇÃO</Text>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>{current?.icon} {current?.label}</Text>
        </View>
        <TouchableOpacity onPress={toggle} style={{ padding: 8, marginRight: 8 }}>
          <Text style={{ fontSize: 18 }}>{mode === 'dark' ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={logout} style={{ padding: 8 }}>
          <Text style={{ fontSize: 18 }}>🚪</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>
        {renderScreen()}
      </View>

      {/* Bottom Nav */}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.border,
        backgroundColor: c.surface, paddingBottom: Platform.OS === 'ios' ? 20 : 8 }}>
        {STUDENT_TABS.map(t => (
          <TouchableOpacity key={t.key} onPress={() => setTab(t.key)} style={{
            flex: 1, alignItems: 'center', paddingVertical: 10,
          }}>
            <Text style={{ fontSize: 22, marginBottom: 2 }}>{t.icon}</Text>
            <Text style={{ fontSize: 10, fontWeight: '700', color: tab === t.key ? c.primary : c.textMuted,
              letterSpacing: 0.5 }}>{t.label.toUpperCase()}</Text>
            {tab === t.key && (
              <View style={{ position: 'absolute', top: 0, left: '25%', right: '25%', height: 2, backgroundColor: c.primary, borderRadius: 1 }} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

// ── TEACHER APP ────────────────────────────────────────────────────────────

const TEACHER_TABS = [
  { key: 'workouts', label: 'Treinos', icon: '📋' },
  { key: 'stretching', label: 'Alongamentos', icon: '🧘' },
  { key: 'presence', label: 'Presença', icon: '📊' },
];

function TeacherApp() {
  const { c, mode, toggle } = useTheme();
  const { logout } = useAuth();
  const [tab, setTab] = useState('workouts');

  const renderScreen = () => {
    switch (tab) {
      case 'workouts': return <TeacherWorkoutManager c={c} />;
      case 'stretching': return <TeacherStretchingManager c={c} />;
      case 'presence': return <TeacherPresenceDashboard c={c} />;
      default: return null;
    }
  };

  const current = TEACHER_TABS.find(t => t.key === tab);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14,
        borderBottomWidth: 1, borderColor: c.border }}>
        <LogoMR c={c} size={32} />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '600', letterSpacing: 1 }}>ÁREA DO PROFESSOR</Text>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>{current?.icon} {current?.label}</Text>
        </View>
        <TouchableOpacity onPress={toggle} style={{ padding: 8, marginRight: 6 }}>
          <Text style={{ fontSize: 18 }}>{mode === 'dark' ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={logout} style={{ padding: 8 }}>
          <Text style={{ fontSize: 18 }}>🚪</Text>
        </TouchableOpacity>
      </View>

      <View style={{ flex: 1 }}>{renderScreen()}</View>

      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.border,
        backgroundColor: c.surface, paddingBottom: Platform.OS === 'ios' ? 20 : 8 }}>
        {TEACHER_TABS.map(t => (
          <TouchableOpacity key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1, alignItems: 'center', paddingVertical: 10 }}>
            <Text style={{ fontSize: 22, marginBottom: 2 }}>{t.icon}</Text>
            <Text style={{ fontSize: 10, fontWeight: '700', color: tab === t.key ? c.primary : c.textMuted,
              letterSpacing: 0.5 }}>{t.label.toUpperCase()}</Text>
            {tab === t.key && (
              <View style={{ position: 'absolute', top: 0, left: '25%', right: '25%', height: 2, backgroundColor: c.primary, borderRadius: 1 }} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────

function AppNavigator() {
  const { role, userId, login } = useAuth();
  if (!role) return <LoginScreen onLogin={login} />;
  if (role === 'teacher') return <TeacherApp />;
  return <StudentApp userId={userId!} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}