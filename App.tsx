/**
 * MR Natação – Marcela Rayane
 * Expo SDK 54 · Offline-first · Dark/Light
 */

import AsyncStorage from '@react-native-async-storage/async-storage'
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react'
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native'
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets
} from 'react-native-safe-area-context'

const { width: SW } = Dimensions.get('window')
const API_BASE = 'http://10.0.70.184:3301'

// ─── TYPES ────────────────────────────────────────────────────────────────────

type Role = 'student' | 'teacher'
type ThemeMode = 'dark' | 'light'

interface User {
  id: string
  name: string
  email: string
  role: Role
  avatar: string
  level?: string
}

interface Exercise {
  id: string
  name: string
  sets: string
  reps: string
  rest: string
  notes: string
}
interface Workout {
  id: string
  title: string
  level: string
  duration: string
  category: string
  assignedTo: string
  exercises: Exercise[]
}
interface Stretching {
  id: string
  type: 'pre' | 'post'
  title: string
  duration: number
  description: string
  instructions: string
}
interface ClassItem {
  id: string
  title: string
  date: string
  time: string
  spots: number
}
interface PresenceSummary {
  classId: string
  classTitle: string
  time: string
  confirmedCount: number
  confirmedStudents: { id: string; name: string; avatar: string }[]
}

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────

const T = {
  // spacing
  s2: 2,
  s4: 4,
  s6: 6,
  s8: 8,
  s10: 10,
  s12: 12,
  s14: 14,
  s16: 16,
  s20: 20,
  s24: 24,
  s32: 32,
  s40: 40,
  s48: 48,
  // radius
  r8: 8,
  r10: 10,
  r12: 12,
  r14: 14,
  r16: 16,
  r20: 20,
  r24: 24,
  r32: 32,
  // font
  f10: 10,
  f11: 11,
  f12: 12,
  f13: 13,
  f14: 14,
  f15: 15,
  f16: 16,
  f18: 18,
  f20: 20,
  f22: 22,
  f28: 28
}

const COLORS = {
  dark: {
    bg: '#07101F',
    bgElevated: '#0C1A2E',
    surface: '#0F2035',
    card: '#132640',
    cardHover: '#172C48',
    border: '#1C3A58',
    borderLight: '#0F2238',
    primary: '#00B4D8',
    primaryMid: '#0096BA',
    primaryDark: '#006E8A',
    primaryGlow: '#00B4D822',
    accent: '#48CAE4',
    text: '#EAF4FD',
    textSub: '#8FB8D4',
    textMuted: '#4E7A9B',
    textDisabled: '#2A4D68',
    success: '#20C997',
    successBg: '#0D3328',
    warning: '#F4A261',
    warningBg: '#3A2010',
    error: '#E63946',
    errorBg: '#380D10',
    tag: '#0B2540',
    overlay: 'rgba(4,10,20,0.88)',
    inputBg: '#091828'
  },
  light: {
    bg: '#F2F8FE',
    bgElevated: '#FAFCFF',
    surface: '#FFFFFF',
    card: '#EDF5FC',
    cardHover: '#E4EFF9',
    border: '#C2DAF0',
    borderLight: '#DFF0FC',
    primary: '#0077A8',
    primaryMid: '#005E87',
    primaryDark: '#004466',
    primaryGlow: '#0077A811',
    accent: '#0096BA',
    text: '#0B1E30',
    textSub: '#2D6080',
    textMuted: '#6890A8',
    textDisabled: '#A8C4D8',
    success: '#0D9488',
    successBg: '#D1FAF0',
    warning: '#C2690A',
    warningBg: '#FEF3C7',
    error: '#C0202B',
    errorBg: '#FEE2E4',
    tag: '#DCF0FC',
    overlay: 'rgba(10,25,45,0.72)',
    inputBg: '#FFFFFF'
  }
}

// ─── THEME CONTEXT ────────────────────────────────────────────────────────────

interface ThemeCtx {
  mode: ThemeMode
  toggle: () => void
  c: typeof COLORS.dark
}
const ThemeCtx = createContext<ThemeCtx>({
  mode: 'dark',
  toggle: () => {},
  c: COLORS.dark
})
const useTheme = () => useContext(ThemeCtx)

function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark')
  useEffect(() => {
    AsyncStorage.getItem('theme').then(v => {
      if (v) setMode(v as ThemeMode)
    })
  }, [])
  const toggle = useCallback(() => {
    setMode(m => {
      const n = m === 'dark' ? 'light' : 'dark'
      AsyncStorage.setItem('theme', n)
      return n
    })
  }, [])
  return (
    <ThemeCtx.Provider value={{ mode, toggle, c: COLORS[mode] }}>
      {children}
    </ThemeCtx.Provider>
  )
}

// ─── AUTH CONTEXT ─────────────────────────────────────────────────────────────

interface AuthCtxType {
  user: User | null
  login: (u: User) => void
  logout: () => void
}
const AuthCtx = createContext<AuthCtxType>({
  user: null,
  login: () => {},
  logout: () => {}
})
const useAuth = () => useContext(AuthCtx)

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  useEffect(() => {
    AsyncStorage.getItem('user').then(v => {
      if (v) setUser(JSON.parse(v))
    })
  }, [])
  const login = useCallback((u: User) => {
    setUser(u)
    AsyncStorage.setItem('user', JSON.stringify(u))
  }, [])
  const logout = useCallback(() => {
    setUser(null)
    AsyncStorage.removeItem('user')
  }, [])
  return (
    <AuthCtx.Provider value={{ user, login, logout }}>
      {children}
    </AuthCtx.Provider>
  )
}

// ─── NETWORK ──────────────────────────────────────────────────────────────────

const CACHE = {
  workouts: 'c_workouts',
  stretchings: 'c_stretchings',
  classes: 'c_classes'
}

function mkSignal(ms: number) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  return { signal: ctrl.signal, clear: () => clearTimeout(t) }
}

async function fetchWithCache<T>(path: string, key: string): Promise<T> {
  const { signal, clear } = mkSignal(6000)
  try {
    const res = await fetch(`${API_BASE}${path}`, { signal })
    clear()
    if (!res.ok) throw new Error('err')
    const data: T = await res.json()
    AsyncStorage.setItem(key, JSON.stringify(data))
    return data
  } catch {
    const c = await AsyncStorage.getItem(key)
    if (c) return JSON.parse(c)
    throw new Error('Sem conexão e sem cache')
  }
}

async function api<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const { signal, clear } = mkSignal(6000)
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  })
  clear()
  return res.json()
}

// ─── PRIMITIVE COMPONENTS ─────────────────────────────────────────────────────

function Pressable({
  children,
  onPress,
  style,
  disabled,
  activeOpacity = 0.75
}: {
  children: ReactNode
  onPress: () => void
  style?: object
  disabled?: boolean
  activeOpacity?: number
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={activeOpacity}
      style={[{ opacity: disabled ? 0.5 : 1 }, style]}
    >
      {children}
    </TouchableOpacity>
  )
}

function Surface({
  children,
  style,
  c
}: {
  children: ReactNode
  style?: object
  c: typeof COLORS.dark
}) {
  return (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderRadius: T.r16,
          borderWidth: 1,
          borderColor: c.border
        },
        style
      ]}
    >
      {children}
    </View>
  )
}

function Chip({
  label,
  color,
  bg
}: {
  label: string
  color: string
  bg: string
}) {
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: T.r32,
        paddingHorizontal: T.s10,
        paddingVertical: T.s4
      }}
    >
      <Text
        style={{
          fontSize: T.f11,
          color,
          fontWeight: '700',
          letterSpacing: 0.4
        }}
      >
        {label}
      </Text>
    </View>
  )
}

function Divider({ c }: { c: typeof COLORS.dark }) {
  return (
    <View
      style={{
        height: 1,
        backgroundColor: c.borderLight,
        marginVertical: T.s8
      }}
    />
  )
}

function Loader({ c }: { c: typeof COLORS.dark }) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: T.s12
      }}
    >
      <ActivityIndicator color={c.primary} size="large" />
      <Text style={{ color: c.textMuted, fontSize: T.f13 }}>Carregando...</Text>
    </View>
  )
}

function Empty({
  emoji,
  title,
  sub,
  c
}: {
  emoji: string
  title: string
  sub: string
  c: typeof COLORS.dark
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: T.s48 }}>
      <Text style={{ fontSize: 44, marginBottom: T.s16 }}>{emoji}</Text>
      <Text
        style={{
          color: c.text,
          fontSize: T.f16,
          fontWeight: '600',
          marginBottom: T.s8
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          color: c.textMuted,
          fontSize: T.f13,
          textAlign: 'center',
          lineHeight: 20
        }}
      >
        {sub}
      </Text>
    </View>
  )
}

function FieldInput({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  secureTextEntry,
  keyboardType,
  c,
  icon
}: {
  label: string
  value: string
  onChangeText: (v: string) => void
  placeholder?: string
  multiline?: boolean
  secureTextEntry?: boolean
  keyboardType?: any
  c: typeof COLORS.dark
  icon?: string
}) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={{ marginBottom: T.s16 }}>
      <Text
        style={{
          fontSize: T.f11,
          fontWeight: '700',
          letterSpacing: 0.8,
          color: c.textMuted,
          marginBottom: T.s8,
          textTransform: 'uppercase'
        }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.inputBg,
          borderRadius: T.r12,
          borderWidth: focused ? 1.5 : 1,
          borderColor: focused ? c.primary : c.border
        }}
      >
        {icon && (
          <Text
            style={{ fontSize: T.f18, paddingLeft: T.s14, paddingRight: T.s4 }}
          >
            {icon}
          </Text>
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.textDisabled}
          multiline={multiline}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            padding: T.s14,
            color: c.text,
            fontSize: T.f15,
            minHeight: multiline ? 88 : undefined,
            textAlignVertical: multiline ? 'top' : undefined
          }}
        />
      </View>
    </View>
  )
}

function PrimaryBtn({
  label,
  onPress,
  loading,
  c,
  variant = 'solid'
}: {
  label: string
  onPress: () => void
  loading?: boolean
  c: typeof COLORS.dark
  variant?: 'solid' | 'outline'
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={{
        borderRadius: T.r14,
        paddingVertical: T.s16,
        paddingHorizontal: T.s24,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: T.s8,
        backgroundColor: variant === 'solid' ? c.primary : 'transparent',
        borderWidth: variant === 'outline' ? 1.5 : 0,
        borderColor: variant === 'outline' ? c.primary : undefined
      }}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'solid' ? '#fff' : c.primary}
          size="small"
        />
      ) : (
        <Text
          style={{
            fontSize: T.f15,
            fontWeight: '700',
            color: variant === 'solid' ? '#fff' : c.primary,
            letterSpacing: 0.2
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}

function IconBtn({
  icon,
  onPress,
  color,
  bg
}: {
  icon: string
  onPress: () => void
  color: string
  bg: string
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 36,
        height: 36,
        borderRadius: T.r8,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <Text style={{ fontSize: T.f16 }}>{icon}</Text>
    </Pressable>
  )
}

// ─── AVATAR ───────────────────────────────────────────────────────────────────

function Avatar({
  initials,
  size = 36,
  c
}: {
  initials: string
  size?: number
  c: typeof COLORS.dark
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.primaryGlow,
        borderWidth: 1.5,
        borderColor: c.primary,
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <Text
        style={{ color: c.primary, fontWeight: '800', fontSize: size * 0.36 }}
      >
        {initials?.substring(0, 2).toUpperCase()}
      </Text>
    </View>
  )
}

// ─── LOGO ─────────────────────────────────────────────────────────────────────

function LogoMR({
  c,
  compact = false
}: {
  c: typeof COLORS.dark
  compact?: boolean
}) {
  if (compact) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: T.s8 }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: T.r8,
            backgroundColor: c.primary,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text
            style={{
              color: '#fff',
              fontWeight: '900',
              fontSize: T.f14,
              letterSpacing: -0.5
            }}
          >
            MR
          </Text>
        </View>
        <View>
          <Text
            style={{
              color: c.text,
              fontWeight: '800',
              fontSize: T.f13,
              letterSpacing: -0.3
            }}
          >
            MR Natação
          </Text>
          <Text
            style={{ color: c.textMuted, fontSize: T.f10, letterSpacing: 0.5 }}
          >
            @natacaocommarcela
          </Text>
        </View>
      </View>
    )
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: T.r20,
          backgroundColor: c.primary,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: T.s6
        }}
      >
        <Text
          style={{
            color: '#fff',
            fontWeight: '900',
            fontSize: T.f28,
            letterSpacing: -1
          }}
        >
          MR
        </Text>
      </View>
      <Text
        style={{
          color: c.text,
          fontWeight: '800',
          fontSize: T.f20,
          letterSpacing: -0.5
        }}
      >
        MR Natação
      </Text>
      <Text
        style={{
          color: c.textMuted,
          fontSize: T.f12,
          letterSpacing: 0.8,
          marginTop: T.s4
        }}
      >
        @natacaocommarcela
      </Text>
    </View>
  )
}

// ─── APP HEADER ───────────────────────────────────────────────────────────────

function AppHeader({
  title,
  subtitle,
  c,
  mode,
  onToggleTheme,
  onLogout,
  user
}: {
  title: string
  subtitle?: string
  c: typeof COLORS.dark
  mode: ThemeMode
  onToggleTheme: () => void
  onLogout: () => void
  user: User
}) {
  return (
    <View
      style={{
        paddingHorizontal: T.s20,
        paddingVertical: T.s12,
        borderBottomWidth: 1,
        borderColor: c.borderLight,
        backgroundColor: c.bgElevated,
        flexDirection: 'row',
        alignItems: 'center'
      }}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: T.f10,
            fontWeight: '700',
            letterSpacing: 1.2,
            color: c.primary,
            textTransform: 'uppercase',
            marginBottom: 2
          }}
        >
          {subtitle ||
            (user.role === 'teacher' ? 'Área da Professora' : 'Área do Aluno')}
        </Text>
        <Text
          style={{
            fontSize: T.f18,
            fontWeight: '800',
            color: c.text,
            letterSpacing: -0.4
          }}
        >
          {title}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: T.s8, alignItems: 'center' }}>
        <Pressable
          onPress={onToggleTheme}
          style={{
            width: 36,
            height: 36,
            borderRadius: T.r8,
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text style={{ fontSize: T.f16 }}>
            {mode === 'dark' ? '☀️' : '🌙'}
          </Text>
        </Pressable>
        <Pressable
          onPress={onLogout}
          style={{
            width: 36,
            height: 36,
            borderRadius: T.r8,
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Avatar initials={user.avatar || user.name} size={28} c={c} />
        </Pressable>
      </View>
    </View>
  )
}

// ─── BOTTOM TAB BAR ───────────────────────────────────────────────────────────

interface TabDef {
  key: string
  label: string
  icon: string
}

function BottomTabBar({
  tabs,
  active,
  onChange,
  c
}: {
  tabs: TabDef[]
  active: string
  onChange: (k: string) => void
  c: typeof COLORS.dark
}) {
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: c.bgElevated,
        borderTopWidth: 1,
        borderColor: c.borderLight,
        paddingBottom: insets.bottom || T.s8,
        paddingTop: T.s8
      }}
    >
      {tabs.map(t => {
        const isActive = t.key === active
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: T.s4
            }}
          >
            {isActive && (
              <View
                style={{
                  position: 'absolute',
                  top: -T.s8,
                  left: '30%',
                  right: '30%',
                  height: 2.5,
                  backgroundColor: c.primary,
                  borderRadius: 2
                }}
              />
            )}
            <Text style={{ fontSize: T.f22, marginBottom: T.s2 }}>
              {t.icon}
            </Text>
            <Text
              style={{
                fontSize: T.f10,
                fontWeight: '700',
                letterSpacing: 0.6,
                color: isActive ? c.primary : c.textMuted,
                textTransform: 'uppercase'
              }}
            >
              {t.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

// ─── MODAL SHEET ──────────────────────────────────────────────────────────────

function Sheet({
  visible,
  onClose,
  title,
  onSave,
  saveLabel = 'Salvar',
  c,
  children
}: {
  visible: boolean
  onClose: () => void
  title: string
  onSave?: () => void
  saveLabel?: string
  c: typeof COLORS.dark
  children: ReactNode
}) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: T.s20,
            paddingVertical: T.s14,
            borderBottomWidth: 1,
            borderColor: c.borderLight,
            backgroundColor: c.bgElevated
          }}
        >
          <Pressable onPress={onClose}>
            <Text
              style={{ color: c.textSub, fontSize: T.f15, fontWeight: '600' }}
            >
              Cancelar
            </Text>
          </Pressable>
          <Text
            style={{
              flex: 1,
              textAlign: 'center',
              color: c.text,
              fontSize: T.f16,
              fontWeight: '700'
            }}
          >
            {title}
          </Text>
          {onSave ? (
            <Pressable onPress={onSave}>
              <Text
                style={{ color: c.primary, fontSize: T.f15, fontWeight: '700' }}
              >
                {saveLabel}
              </Text>
            </Pressable>
          ) : (
            <View style={{ width: 50 }} />
          )}
        </View>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={{ padding: T.s20 }}>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

// ─── LEVEL HELPERS ────────────────────────────────────────────────────────────

function levelStyle(level: string, c: typeof COLORS.dark) {
  if (level === 'Iniciante' || level === 'Iniciante')
    return { color: c.success, bg: c.successBg }
  if (level === 'Intermediário' || level === 'Intermediario')
    return { color: c.warning, bg: c.warningBg }
  return { color: c.error, bg: c.errorBg }
}

// ─── LOGIN SCREEN ─────────────────────────────────────────────────────────────

function LoginScreen() {
  const { c, mode, toggle } = useTheme()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const fadeAnim = useRef(new Animated.Value(0)).current
  const slideAnim = useRef(new Animated.Value(32)).current

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 80,
        friction: 12,
        useNativeDriver: true
      })
    ]).start()
  }, [])

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Preencha email e senha.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await api<{ success: boolean; user?: User; error?: string }>(
        '/auth/login',
        'POST',
        { email: email.trim(), password }
      )
      if (res.success && res.user) {
        login(res.user)
      } else {
        setError(res.error || 'Credenciais inválidas.')
      }
    } catch {
      setError('Sem conexão com o servidor.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={c.bg}
      />

      {/* Decorative background circles */}
      <View
        style={{
          position: 'absolute',
          top: -60,
          right: -60,
          width: 220,
          height: 220,
          borderRadius: 110,
          backgroundColor: c.primary,
          opacity: 0.06
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 60,
          right: 20,
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: c.accent,
          opacity: 0.08
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 80,
          left: -40,
          width: 160,
          height: 160,
          borderRadius: 80,
          backgroundColor: c.primary,
          opacity: 0.05
        }}
      />

      {/* Theme toggle */}
      <View
        style={{ position: 'absolute', top: T.s20, right: T.s20, zIndex: 10 }}
      >
        <Pressable
          onPress={toggle}
          style={{
            width: 38,
            height: 38,
            borderRadius: T.r8,
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text style={{ fontSize: T.f16 }}>
            {mode === 'dark' ? '☀️' : '🌙'}
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              paddingHorizontal: T.s32,
              paddingVertical: T.s40
            }}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }}
            >
              {/* Logo */}
              <View style={{ alignItems: 'center', marginBottom: T.s48 }}>
                <LogoMR c={c} />
              </View>

              {/* Form card */}
              <View
                style={{
                  backgroundColor: c.surface,
                  borderRadius: T.r20,
                  borderWidth: 1,
                  borderColor: c.border,
                  padding: T.s24,
                  marginBottom: T.s20
                }}
              >
                <Text
                  style={{
                    fontSize: T.f18,
                    fontWeight: '800',
                    color: c.text,
                    marginBottom: T.s4,
                    letterSpacing: -0.3
                  }}
                >
                  Bem-vinda de volta 👋
                </Text>
                <Text
                  style={{
                    fontSize: T.f13,
                    color: c.textMuted,
                    marginBottom: T.s24,
                    lineHeight: 20
                  }}
                >
                  Entre com suas credenciais para acessar o app.
                </Text>

                <FieldInput
                  label="E-mail"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="seu@email.com"
                  keyboardType="email-address"
                  icon="📧"
                  c={c}
                />
                <FieldInput
                  label="Senha"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  secureTextEntry
                  icon="🔒"
                  c={c}
                />

                {error ? (
                  <View
                    style={{
                      backgroundColor: c.errorBg,
                      borderRadius: T.r8,
                      padding: T.s12,
                      marginBottom: T.s16,
                      borderLeftWidth: 3,
                      borderLeftColor: c.error
                    }}
                  >
                    <Text
                      style={{
                        color: c.error,
                        fontSize: T.f13,
                        fontWeight: '600'
                      }}
                    >
                      {error}
                    </Text>
                  </View>
                ) : null}

                <PrimaryBtn
                  label="Entrar"
                  onPress={handleLogin}
                  loading={loading}
                  c={c}
                />
              </View>

              {/* Hint */}
              <View
                style={{
                  backgroundColor: c.primaryGlow,
                  borderRadius: T.r12,
                  padding: T.s16,
                  borderWidth: 1,
                  borderColor: c.primary + '33'
                }}
              >
                <Text
                  style={{
                    color: c.primary,
                    fontSize: T.f11,
                    fontWeight: '700',
                    letterSpacing: 0.5,
                    marginBottom: T.s6
                  }}
                >
                  💡 CREDENCIAIS DE TESTE
                </Text>
                <Text
                  style={{ color: c.textSub, fontSize: T.f12, lineHeight: 20 }}
                >
                  Professora:{' '}
                  <Text style={{ fontWeight: '700' }}>marcela@natacao.com</Text>
                  {'\n'}
                  Aluno:{' '}
                  <Text style={{ fontWeight: '700' }}>ana@natacao.com</Text>
                  {'\n'}
                  Senha de todos:{' '}
                  <Text style={{ fontWeight: '700' }}>aluno123</Text> (prof:
                  marcela123)
                </Text>
              </View>
            </Animated.View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

// ─── WORKOUT DETAIL MODAL ─────────────────────────────────────────────────────

function WorkoutDetailSheet({
  workout,
  visible,
  onClose,
  c
}: {
  workout: Workout | null
  visible: boolean
  onClose: () => void
  c: typeof COLORS.dark
}) {
  if (!workout) return null
  const lv = levelStyle(workout.level, c)
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        {/* Header */}
        <View
          style={{
            paddingHorizontal: T.s20,
            paddingVertical: T.s14,
            borderBottomWidth: 1,
            borderColor: c.borderLight,
            backgroundColor: c.bgElevated,
            flexDirection: 'row',
            alignItems: 'center'
          }}
        >
          <Pressable onPress={onClose} style={{ marginRight: T.s16 }}>
            <Text
              style={{ color: c.primary, fontSize: T.f15, fontWeight: '600' }}
            >
              ← Voltar
            </Text>
          </Pressable>
          <Text
            style={{
              flex: 1,
              color: c.text,
              fontSize: T.f16,
              fontWeight: '700'
            }}
            numberOfLines={1}
          >
            {workout.title}
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: T.s20 }}>
          {/* Meta chips */}
          <View
            style={{
              flexDirection: 'row',
              gap: T.s8,
              marginBottom: T.s24,
              flexWrap: 'wrap'
            }}
          >
            <Chip label={workout.level} color={lv.color} bg={lv.bg} />
            <Chip
              label={workout.duration}
              color={c.primary}
              bg={c.primaryGlow}
            />
            <Chip
              label={workout.category}
              color={c.accent}
              bg={c.primaryGlow}
            />
          </View>

          {/* Exercise list */}
          {workout.exercises?.map((ex, i) => (
            <Surface
              key={ex.id}
              c={c}
              style={{ marginBottom: T.s10, padding: T.s16 }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  marginBottom: T.s12
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: T.r8,
                    backgroundColor: c.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: T.s12,
                    flexShrink: 0
                  }}
                >
                  <Text
                    style={{
                      color: '#fff',
                      fontWeight: '800',
                      fontSize: T.f12
                    }}
                  >
                    {i + 1}
                  </Text>
                </View>
                <Text
                  style={{
                    flex: 1,
                    color: c.text,
                    fontSize: T.f15,
                    fontWeight: '700',
                    lineHeight: 22
                  }}
                >
                  {ex.name}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  gap: T.s20,
                  marginBottom: ex.notes ? T.s12 : 0
                }}
              >
                <View>
                  <Text
                    style={{
                      fontSize: T.f10,
                      fontWeight: '700',
                      color: c.textMuted,
                      letterSpacing: 0.8,
                      marginBottom: 3
                    }}
                  >
                    SÉRIES
                  </Text>
                  <Text
                    style={{
                      fontSize: T.f20,
                      fontWeight: '800',
                      color: c.primary
                    }}
                  >
                    {ex.sets}
                  </Text>
                </View>
                <View>
                  <Text
                    style={{
                      fontSize: T.f10,
                      fontWeight: '700',
                      color: c.textMuted,
                      letterSpacing: 0.8,
                      marginBottom: 3
                    }}
                  >
                    DISTÂNCIA
                  </Text>
                  <Text
                    style={{
                      fontSize: T.f20,
                      fontWeight: '800',
                      color: c.accent
                    }}
                  >
                    {ex.reps}
                  </Text>
                </View>
                {ex.rest ? (
                  <View>
                    <Text
                      style={{
                        fontSize: T.f10,
                        fontWeight: '700',
                        color: c.textMuted,
                        letterSpacing: 0.8,
                        marginBottom: 3
                      }}
                    >
                      DESCANSO
                    </Text>
                    <Text
                      style={{
                        fontSize: T.f20,
                        fontWeight: '800',
                        color: c.warning
                      }}
                    >
                      {ex.rest}
                    </Text>
                  </View>
                ) : null}
              </View>

              {ex.notes ? (
                <View
                  style={{
                    backgroundColor: c.tag,
                    borderRadius: T.r8,
                    padding: T.s10,
                    borderLeftWidth: 2.5,
                    borderLeftColor: c.primary
                  }}
                >
                  <Text
                    style={{
                      color: c.textSub,
                      fontSize: T.f13,
                      lineHeight: 19
                    }}
                  >
                    {ex.notes}
                  </Text>
                </View>
              ) : null}
            </Surface>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

// ─── STUDENT: TREINOS ─────────────────────────────────────────────────────────

const LEVELS = ['Todos', 'Iniciante', 'Intermediário', 'Avançado']

function StudentWorkouts({ c }: { c: typeof COLORS.dark }) {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('Todos')
  const [selected, setSelected] = useState<Workout | null>(null)

  useEffect(() => {
    fetchWithCache<Workout[]>('/workouts', CACHE.workouts)
      .then(setWorkouts)
      .finally(() => setLoading(false))
  }, [])

  const list =
    filter === 'Todos' ? workouts : workouts.filter(w => w.level === filter)

  return (
    <View style={{ flex: 1 }}>
      {/* Filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: T.s20,
          paddingVertical: T.s12,
          gap: T.s8
        }}
      >
        {LEVELS.map(l => {
          const active = filter === l
          return (
            <Pressable
              key={l}
              onPress={() => setFilter(l)}
              style={{
                paddingHorizontal: T.s16,
                paddingVertical: T.s8,
                borderRadius: T.r32,
                borderWidth: 1,
                backgroundColor: active ? c.primary : c.card,
                borderColor: active ? c.primary : c.border
              }}
            >
              <Text
                style={{
                  fontSize: T.f13,
                  fontWeight: '700',
                  color: active ? '#fff' : c.textSub
                }}
              >
                {l}
              </Text>
            </Pressable>
          )
        })}
      </ScrollView>

      {loading ? (
        <Loader c={c} />
      ) : (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: T.s20,
            paddingBottom: T.s32
          }}
        >
          {list.length === 0 ? (
            <Empty
              emoji="🏊"
              title="Nenhum treino"
              sub="Nenhum treino encontrado para este nível."
              c={c}
            />
          ) : (
            list.map(w => {
              const lv = levelStyle(w.level, c)
              return (
                <Pressable
                  key={w.id}
                  onPress={() => setSelected(w)}
                  style={{ marginBottom: T.s12 }}
                >
                  <Surface c={c} style={{ padding: T.s16 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start'
                      }}
                    >
                      <View style={{ flex: 1, marginRight: T.s12 }}>
                        <Text
                          style={{
                            color: c.text,
                            fontSize: T.f16,
                            fontWeight: '700',
                            marginBottom: T.s8,
                            lineHeight: 22
                          }}
                        >
                          {w.title}
                        </Text>
                        <View
                          style={{
                            flexDirection: 'row',
                            gap: T.s6,
                            flexWrap: 'wrap'
                          }}
                        >
                          <Chip label={w.level} color={lv.color} bg={lv.bg} />
                          <Chip
                            label={w.category}
                            color={c.primary}
                            bg={c.primaryGlow}
                          />
                        </View>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: T.s4 }}>
                        <Text style={{ fontSize: T.f22 }}>🏊</Text>
                        <Text
                          style={{
                            color: c.textMuted,
                            fontSize: T.f11,
                            fontWeight: '600'
                          }}
                        >
                          {w.duration}
                        </Text>
                      </View>
                    </View>
                    <Divider c={c} />
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <Text style={{ color: c.textMuted, fontSize: T.f12 }}>
                        {w.exercises?.length ?? 0} exercícios
                      </Text>
                      <Text
                        style={{
                          color: c.primary,
                          fontSize: T.f12,
                          fontWeight: '700'
                        }}
                      >
                        Ver detalhes →
                      </Text>
                    </View>
                  </Surface>
                </Pressable>
              )
            })
          )}
        </ScrollView>
      )}

      <WorkoutDetailSheet
        workout={selected}
        visible={!!selected}
        onClose={() => setSelected(null)}
        c={c}
      />
    </View>
  )
}

// ─── STUDENT: ALONGAMENTOS ────────────────────────────────────────────────────

function StudentStretching({ c }: { c: typeof COLORS.dark }) {
  const [all, setAll] = useState<Stretching[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'pre' | 'post'>('pre')

  useEffect(() => {
    fetchWithCache<Stretching[]>('/stretchings', CACHE.stretchings)
      .then(setAll)
      .finally(() => setLoading(false))
  }, [])

  const list = all.filter(s => s.type === tab)

  return (
    <View style={{ flex: 1 }}>
      {/* Segmented */}
      <View
        style={{
          flexDirection: 'row',
          margin: T.s20,
          marginBottom: T.s4,
          backgroundColor: c.card,
          borderRadius: T.r12,
          padding: 4,
          borderWidth: 1,
          borderColor: c.border
        }}
      >
        {(['pre', 'post'] as const).map(t => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={{
              flex: 1,
              paddingVertical: T.s10,
              borderRadius: T.r10,
              alignItems: 'center',
              backgroundColor: tab === t ? c.primary : 'transparent'
            }}
          >
            <Text
              style={{
                color: tab === t ? '#fff' : c.textSub,
                fontWeight: '700',
                fontSize: T.f13
              }}
            >
              {t === 'pre' ? '⚡  Pré-treino' : '🧘  Pós-treino'}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <Loader c={c} />
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: T.s20,
            paddingTop: T.s16,
            paddingBottom: T.s32
          }}
        >
          {list.length === 0 ? (
            <Empty
              emoji="🧘"
              title="Sem alongamentos"
              sub="A professora ainda não cadastrou alongamentos aqui."
              c={c}
            />
          ) : (
            list.map(s => (
              <Surface
                key={s.id}
                c={c}
                style={{ marginBottom: T.s12, padding: T.s16 }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: T.s10
                  }}
                >
                  <Text
                    style={{
                      flex: 1,
                      color: c.text,
                      fontSize: T.f15,
                      fontWeight: '700',
                      marginRight: T.s8
                    }}
                  >
                    {s.title}
                  </Text>
                  <View
                    style={{
                      backgroundColor: c.primaryGlow,
                      borderRadius: T.r20,
                      paddingHorizontal: T.s10,
                      paddingVertical: T.s4,
                      borderWidth: 1,
                      borderColor: c.primary + '44'
                    }}
                  >
                    <Text
                      style={{
                        color: c.primary,
                        fontWeight: '800',
                        fontSize: T.f12
                      }}
                    >
                      {s.duration}s
                    </Text>
                  </View>
                </View>
                <Text
                  style={{
                    color: c.textSub,
                    fontSize: T.f13,
                    lineHeight: 20,
                    marginBottom: T.s10
                  }}
                >
                  {s.description}
                </Text>
                <View
                  style={{
                    backgroundColor: c.tag,
                    borderRadius: T.r8,
                    padding: T.s12,
                    borderLeftWidth: 2.5,
                    borderLeftColor: c.accent
                  }}
                >
                  <Text
                    style={{
                      color: c.textMuted,
                      fontSize: T.f10,
                      fontWeight: '700',
                      letterSpacing: 0.8,
                      marginBottom: T.s6
                    }}
                  >
                    COMO FAZER
                  </Text>
                  <Text
                    style={{ color: c.text, fontSize: T.f13, lineHeight: 20 }}
                  >
                    {s.instructions}
                  </Text>
                </View>
              </Surface>
            ))
          )}
        </ScrollView>
      )}
    </View>
  )
}

// ─── STUDENT: PRESENÇA ────────────────────────────────────────────────────────

function StudentPresence({
  c,
  userId
}: {
  c: typeof COLORS.dark
  userId: string
}) {
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const cls = await fetchWithCache<ClassItem[]>('/classes', CACHE.classes)
      setClasses(cls)
      const pres = await api<any[]>(`/presences?studentId=${userId}`)
      setConfirmed(new Set(pres.map(p => p.classId)))
    } catch {
      const cached = await AsyncStorage.getItem('pres_' + userId)
      if (cached) setConfirmed(new Set(JSON.parse(cached)))
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  const toggle = async (classId: string) => {
    setToggling(classId)
    try {
      const res = await api<{ confirmed: boolean }>(
        '/presences/toggle',
        'POST',
        { studentId: userId, classId }
      )
      setConfirmed(prev => {
        const next = new Set(prev)
        res.confirmed ? next.add(classId) : next.delete(classId)
        AsyncStorage.setItem('pres_' + userId, JSON.stringify([...next]))
        return next
      })
    } catch {
      Alert.alert('Sem conexão', 'Não foi possível confirmar agora.')
    } finally {
      setToggling(null)
    }
  }

  if (loading) return <Loader c={c} />

  const dateLabel = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })

  return (
    <ScrollView
      contentContainerStyle={{ padding: T.s20, paddingBottom: T.s32 }}
    >
      {/* Date card */}
      <View
        style={{
          backgroundColor: c.primaryGlow,
          borderRadius: T.r16,
          padding: T.s16,
          marginBottom: T.s20,
          borderWidth: 1,
          borderColor: c.primary + '33',
          flexDirection: 'row',
          alignItems: 'center',
          gap: T.s12
        }}
      >
        <Text style={{ fontSize: T.f28 }}>📅</Text>
        <View>
          <Text
            style={{
              color: c.primary,
              fontSize: T.f11,
              fontWeight: '700',
              letterSpacing: 0.8,
              marginBottom: 3
            }}
          >
            AULAS DE HOJE
          </Text>
          <Text
            style={{
              color: c.text,
              fontSize: T.f14,
              fontWeight: '600',
              textTransform: 'capitalize'
            }}
          >
            {dateLabel}
          </Text>
        </View>
      </View>

      {classes.length === 0 ? (
        <Empty
          emoji="📅"
          title="Nenhuma aula"
          sub="Não há aulas cadastradas para hoje."
          c={c}
        />
      ) : (
        classes.map(cls => {
          const isConfirmed = confirmed.has(cls.id)
          const busy = toggling === cls.id
          return (
            <Surface
              key={cls.id}
              c={c}
              style={{
                marginBottom: T.s12,
                padding: T.s16,
                borderColor: isConfirmed ? c.success + '55' : c.border
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <View style={{ flex: 1, marginRight: T.s12 }}>
                  <Text
                    style={{
                      color: c.text,
                      fontSize: T.f16,
                      fontWeight: '700',
                      marginBottom: T.s4
                    }}
                  >
                    {cls.title}
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: T.f13 }}>
                    🕐 {cls.time} · {cls.spots} vagas
                  </Text>
                </View>

                <Pressable
                  onPress={() => toggle(cls.id)}
                  disabled={busy}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: T.r12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isConfirmed ? c.success + '20' : c.card,
                    borderWidth: 2,
                    borderColor: isConfirmed ? c.success : c.border
                  }}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color={c.primary} />
                  ) : (
                    <Text style={{ fontSize: T.f22 }}>
                      {isConfirmed ? '✅' : '⬜'}
                    </Text>
                  )}
                </Pressable>
              </View>

              {isConfirmed && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: T.s6,
                    marginTop: T.s10,
                    paddingTop: T.s10,
                    borderTopWidth: 1,
                    borderColor: c.success + '33'
                  }}
                >
                  <View
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 4,
                      backgroundColor: c.success
                    }}
                  />
                  <Text
                    style={{
                      color: c.success,
                      fontSize: T.f12,
                      fontWeight: '700'
                    }}
                  >
                    Presença confirmada
                  </Text>
                </View>
              )}
            </Surface>
          )
        })
      )}
    </ScrollView>
  )
}

// ─── TEACHER: GERENCIAR TREINOS ───────────────────────────────────────────────

function TeacherWorkouts({ c }: { c: typeof COLORS.dark }) {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Workout | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    level: 'Iniciante',
    duration: '',
    exercises: '',
    category: 'Técnica'
  })

  const load = () => {
    setLoading(true)
    fetchWithCache<Workout[]>('/workouts', CACHE.workouts)
      .then(setWorkouts)
      .finally(() => setLoading(false))
  }
  useEffect(() => {
    load()
  }, [])

  const openNew = () => {
    setEditing(null)
    setForm({
      title: '',
      level: 'Iniciante',
      duration: '',
      category: 'Técnica',
      exercises: ''
    })
    setShowForm(true)
  }
  const openEdit = (w: Workout) => {
    setEditing(w)
    setForm({
      title: w.title,
      level: w.level,
      duration: w.duration,
      category: w.category,
      exercises: String(w.exercises)
    })
    setShowForm(true)
  }

  const save = async () => {
    if (!form.title.trim())
      return Alert.alert('Atenção', 'Informe o título do treino.')
    setSaving(true)
    try {
      if (editing) {
        await api(`/workouts/${editing.id}`, 'PUT', form)
      } else {
        await api('/workouts', 'POST', {
          ...form,
          exercises: [],
          assignedTo: 'all'
        })
      }
      setShowForm(false)
      load()
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  const remove = (id: string) => {
    Alert.alert('Excluir treino', 'Esta ação não pode ser desfeita.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await api(`/workouts/${id}`, 'DELETE')
          load()
        }
      }
    ])
  }

  if (loading) return <Loader c={c} />

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          paddingHorizontal: T.s20,
          paddingTop: T.s16,
          paddingBottom: T.s8
        }}
      >
        <PrimaryBtn label="+ Novo Treino" onPress={openNew} c={c} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: T.s20,
          paddingBottom: T.s32
        }}
      >
        {workouts.length === 0 ? (
          <Empty
            emoji="📋"
            title="Nenhum treino"
            sub="Crie o primeiro treino para seus alunos."
            c={c}
          />
        ) : (
          workouts.map(w => {
            const lv = levelStyle(w.level, c)
            return (
              <Surface
                key={w.id}
                c={c}
                style={{ marginBottom: T.s10, padding: T.s16 }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between'
                  }}
                >
                  <View style={{ flex: 1, marginRight: T.s10 }}>
                    <Text
                      style={{
                        color: c.text,
                        fontSize: T.f15,
                        fontWeight: '700',
                        marginBottom: T.s8,
                        lineHeight: 22
                      }}
                    >
                      {w.title}
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        gap: T.s6,
                        flexWrap: 'wrap'
                      }}
                    >
                      <Chip label={w.level} color={lv.color} bg={lv.bg} />
                      <Chip
                        label={w.duration}
                        color={c.primary}
                        bg={c.primaryGlow}
                      />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: T.s8 }}>
                    <IconBtn
                      icon="✏️"
                      onPress={() => openEdit(w)}
                      color={c.primary}
                      bg={c.primaryGlow}
                    />
                    <IconBtn
                      icon="🗑️"
                      onPress={() => remove(w.id)}
                      color={c.error}
                      bg={c.errorBg}
                    />
                  </View>
                </View>
              </Surface>
            )
          })
        )}
      </ScrollView>

      <Sheet
        visible={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Editar Treino' : 'Novo Treino'}
        onSave={save}
        saveLabel={saving ? '...' : 'Salvar'}
        c={c}
      >
        <FieldInput
          label="Título"
          value={form.title}
          onChangeText={v => setForm(f => ({ ...f, title: v }))}
          placeholder="Ex: Treino A – Nado Livre"
          c={c}
        />
        <FieldInput
          label="Duração"
          value={form.duration}
          onChangeText={v => setForm(f => ({ ...f, duration: v }))}
          placeholder="Ex: 45 min"
          c={c}
        />
        <FieldInput
          label="Exercício"
          value={form.exercises}
          onChangeText={v => setForm(f => ({ ...f, exercises: v }))}
          placeholder="Digite o exercício"
          c={c}
        />

        <Text
          style={{
            fontSize: T.f11,
            fontWeight: '700',
            letterSpacing: 0.8,
            color: c.textMuted,
            marginBottom: T.s10,
            textTransform: 'uppercase'
          }}
        >
          Nível
        </Text>
        <View style={{ flexDirection: 'row', gap: T.s8, marginBottom: T.s20 }}>
          {['Iniciante', 'Intermediário', 'Avançado'].map(l => (
            <Pressable
              key={l}
              onPress={() => setForm(f => ({ ...f, level: l }))}
              style={{
                flex: 1,
                paddingVertical: T.s10,
                borderRadius: T.r10,
                alignItems: 'center',
                backgroundColor: form.level === l ? c.primary : c.card,
                borderWidth: 1,
                borderColor: form.level === l ? c.primary : c.border
              }}
            >
              <Text
                style={{
                  color: form.level === l ? '#fff' : c.textSub,
                  fontSize: T.f12,
                  fontWeight: '700'
                }}
              >
                {l}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text
          style={{
            fontSize: T.f11,
            fontWeight: '700',
            letterSpacing: 0.8,
            color: c.textMuted,
            marginBottom: T.s10,
            textTransform: 'uppercase'
          }}
        >
          Categoria
        </Text>
        <View style={{ flexDirection: 'row', gap: T.s8 }}>
          {['Técnica', 'Resistência', 'Velocidade'].map(cat => (
            <Pressable
              key={cat}
              onPress={() => setForm(f => ({ ...f, category: cat }))}
              style={{
                flex: 1,
                paddingVertical: T.s10,
                borderRadius: T.r10,
                alignItems: 'center',
                backgroundColor: form.category === cat ? c.accent : c.card,
                borderWidth: 1,
                borderColor: form.category === cat ? c.accent : c.border
              }}
            >
              <Text
                style={{
                  color: form.category === cat ? '#fff' : c.textSub,
                  fontSize: T.f12,
                  fontWeight: '700'
                }}
              >
                {cat}
              </Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  )
}

// ─── TEACHER: ALONGAMENTOS ────────────────────────────────────────────────────

function TeacherStretching({ c }: { c: typeof COLORS.dark }) {
  const [all, setAll] = useState<Stretching[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    type: 'pre' as 'pre' | 'post',
    duration: '',
    description: '',
    instructions: ''
  })

  const load = () => {
    setLoading(true)
    fetchWithCache<Stretching[]>('/stretchings', CACHE.stretchings)
      .then(setAll)
      .finally(() => setLoading(false))
  }
  useEffect(() => {
    load()
  }, [])

  const save = async () => {
    if (!form.title.trim()) return Alert.alert('Atenção', 'Informe o título.')
    setSaving(true)
    try {
      await api('/stretchings', 'POST', {
        ...form,
        duration: parseInt(form.duration) || 30
      })
      setShowForm(false)
      load()
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar.')
    } finally {
      setSaving(false)
    }
  }

  const remove = (id: string) => {
    Alert.alert('Excluir', 'Remover este alongamento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          await api(`/stretchings/${id}`, 'DELETE')
          load()
        }
      }
    ])
  }

  if (loading) return <Loader c={c} />

  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          paddingHorizontal: T.s20,
          paddingTop: T.s16,
          paddingBottom: T.s8
        }}
      >
        <PrimaryBtn
          label="+ Novo Alongamento"
          onPress={() => {
            setForm({
              title: '',
              type: 'pre',
              duration: '',
              description: '',
              instructions: ''
            })
            setShowForm(true)
          }}
          c={c}
          variant="outline"
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: T.s20,
          paddingBottom: T.s32
        }}
      >
        {(['pre', 'post'] as const).map(type => {
          const items = all.filter(s => s.type === type)
          return (
            <View key={type}>
              <Text
                style={{
                  fontSize: T.f10,
                  fontWeight: '700',
                  letterSpacing: 1.5,
                  color: c.textMuted,
                  textTransform: 'uppercase',
                  marginBottom: T.s12,
                  marginTop: T.s8
                }}
              >
                {type === 'pre' ? '⚡  Pré-treino' : '🧘  Pós-treino'}
              </Text>
              {items.length === 0 && (
                <Text
                  style={{
                    color: c.textDisabled,
                    fontSize: T.f13,
                    marginBottom: T.s16
                  }}
                >
                  Nenhum cadastrado.
                </Text>
              )}
              {items.map(s => (
                <Surface
                  key={s.id}
                  c={c}
                  style={{ marginBottom: T.s10, padding: T.s14 }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        color: c.text,
                        fontSize: T.f14,
                        fontWeight: '700',
                        marginRight: T.s10
                      }}
                    >
                      {s.title}
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        gap: T.s8,
                        alignItems: 'center'
                      }}
                    >
                      <Text
                        style={{
                          color: c.primary,
                          fontWeight: '800',
                          fontSize: T.f13
                        }}
                      >
                        {s.duration}s
                      </Text>
                      <IconBtn
                        icon="🗑️"
                        onPress={() => remove(s.id)}
                        color={c.error}
                        bg={c.errorBg}
                      />
                    </View>
                  </View>
                  {s.description ? (
                    <Text
                      style={{
                        color: c.textMuted,
                        fontSize: T.f12,
                        marginTop: T.s6,
                        lineHeight: 18
                      }}
                      numberOfLines={2}
                    >
                      {s.description}
                    </Text>
                  ) : null}
                </Surface>
              ))}
            </View>
          )
        })}
      </ScrollView>

      <Sheet
        visible={showForm}
        onClose={() => setShowForm(false)}
        title="Novo Alongamento"
        onSave={save}
        saveLabel={saving ? '...' : 'Salvar'}
        c={c}
      >
        <FieldInput
          label="Título"
          value={form.title}
          onChangeText={v => setForm(f => ({ ...f, title: v }))}
          placeholder="Ex: Mobilidade de Ombros"
          c={c}
        />
        <FieldInput
          label="Duração (segundos)"
          value={form.duration}
          onChangeText={v => setForm(f => ({ ...f, duration: v }))}
          placeholder="Ex: 45"
          c={c}
          keyboardType="number-pad"
        />

        <Text
          style={{
            fontSize: T.f11,
            fontWeight: '700',
            letterSpacing: 0.8,
            color: c.textMuted,
            marginBottom: T.s10,
            textTransform: 'uppercase'
          }}
        >
          Tipo
        </Text>
        <View style={{ flexDirection: 'row', gap: T.s8, marginBottom: T.s20 }}>
          {(['pre', 'post'] as const).map(t => (
            <Pressable
              key={t}
              onPress={() => setForm(f => ({ ...f, type: t }))}
              style={{
                flex: 1,
                paddingVertical: T.s10,
                borderRadius: T.r10,
                alignItems: 'center',
                backgroundColor: form.type === t ? c.primary : c.card,
                borderWidth: 1,
                borderColor: form.type === t ? c.primary : c.border
              }}
            >
              <Text
                style={{
                  color: form.type === t ? '#fff' : c.textSub,
                  fontWeight: '600',
                  fontSize: T.f13
                }}
              >
                {t === 'pre' ? '⚡  Pré' : '🧘  Pós'}
              </Text>
            </Pressable>
          ))}
        </View>

        <FieldInput
          label="Descrição"
          value={form.description}
          onChangeText={v => setForm(f => ({ ...f, description: v }))}
          placeholder="Objetivo do alongamento..."
          c={c}
          multiline
        />
        <FieldInput
          label="Instruções"
          value={form.instructions}
          onChangeText={v => setForm(f => ({ ...f, instructions: v }))}
          placeholder="Passo a passo de como executar..."
          c={c}
          multiline
        />
      </Sheet>
    </View>
  )
}

// ─── TEACHER: PRESENÇA ────────────────────────────────────────────────────────

function TeacherPresence({ c }: { c: typeof COLORS.dark }) {
  const [summary, setSummary] = useState<PresenceSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    try {
      const data = await api<PresenceSummary[]>('/presences/summary')
      setSummary(data)
    } catch {
      Alert.alert('Erro', 'Sem conexão com o servidor.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const total = summary.reduce((a, s) => a + s.confirmedCount, 0)

  if (loading) return <Loader c={c} />

  return (
    <ScrollView
      contentContainerStyle={{ padding: T.s20, paddingBottom: T.s32 }}
    >
      {/* Stats */}
      <View style={{ flexDirection: 'row', gap: T.s12, marginBottom: T.s20 }}>
        {[
          { label: 'Confirmações', value: total, color: c.primary },
          { label: 'Turmas hoje', value: summary.length, color: c.success }
        ].map(stat => (
          <Surface
            key={stat.label}
            c={c}
            style={{ flex: 1, padding: T.s16, alignItems: 'center' }}
          >
            <Text
              style={{
                fontSize: T.f28,
                fontWeight: '800',
                color: stat.color,
                marginBottom: T.s4
              }}
            >
              {stat.value}
            </Text>
            <Text
              style={{
                color: c.textMuted,
                fontSize: T.f11,
                fontWeight: '600',
                letterSpacing: 0.5
              }}
            >
              {stat.label.toUpperCase()}
            </Text>
          </Surface>
        ))}
      </View>

      <Pressable
        onPress={() => load(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: T.s8,
          paddingVertical: T.s12,
          borderRadius: T.r10,
          backgroundColor: c.card,
          borderWidth: 1,
          borderColor: c.border,
          marginBottom: T.s20
        }}
      >
        {refreshing ? (
          <ActivityIndicator size="small" color={c.primary} />
        ) : (
          <Text
            style={{ color: c.primary, fontSize: T.f13, fontWeight: '700' }}
          >
            🔄 Atualizar
          </Text>
        )}
      </Pressable>

      {summary.length === 0 ? (
        <Empty
          emoji="📊"
          title="Sem turmas"
          sub="Não há turmas cadastradas para hoje."
          c={c}
        />
      ) : (
        summary.map(s => (
          <Surface
            key={s.classId}
            c={c}
            style={{ marginBottom: T.s12, padding: T.s16 }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: T.s12
              }}
            >
              <View>
                <Text
                  style={{
                    color: c.text,
                    fontSize: T.f15,
                    fontWeight: '700',
                    marginBottom: T.s4
                  }}
                >
                  {s.classTitle}
                </Text>
                <Text style={{ color: c.textMuted, fontSize: T.f13 }}>
                  🕐 {s.time}
                </Text>
              </View>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: T.r12,
                  backgroundColor: c.primaryGlow,
                  borderWidth: 1,
                  borderColor: c.primary + '44',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Text
                  style={{
                    color: c.primary,
                    fontSize: T.f18,
                    fontWeight: '800'
                  }}
                >
                  {s.confirmedCount}
                </Text>
              </View>
            </View>

            {s.confirmedStudents.length > 0 ? (
              <>
                <Divider c={c} />
                <Text
                  style={{
                    color: c.textMuted,
                    fontSize: T.f10,
                    fontWeight: '700',
                    letterSpacing: 1,
                    marginBottom: T.s10
                  }}
                >
                  ALUNOS CONFIRMADOS
                </Text>
                <View
                  style={{ flexDirection: 'row', flexWrap: 'wrap', gap: T.s8 }}
                >
                  {s.confirmedStudents.map(st => (
                    <View
                      key={st.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: T.s6,
                        backgroundColor: c.tag,
                        borderRadius: T.r20,
                        paddingHorizontal: T.s10,
                        paddingVertical: T.s6
                      }}
                    >
                      <Avatar initials={st.avatar} size={22} c={c} />
                      <Text
                        style={{
                          color: c.textSub,
                          fontSize: T.f12,
                          fontWeight: '600'
                        }}
                      >
                        {st.name}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <Text
                style={{
                  color: c.textDisabled,
                  fontSize: T.f13,
                  marginTop: T.s4
                }}
              >
                Nenhuma confirmação ainda
              </Text>
            )}
          </Surface>
        ))
      )}
    </ScrollView>
  )
}

// ─── STUDENT APP ──────────────────────────────────────────────────────────────

const STUDENT_TABS: TabDef[] = [
  { key: 'workouts', label: 'Treinos', icon: '🏊' },
  { key: 'stretching', label: 'Alongamentos', icon: '🧘' },
  { key: 'presence', label: 'Presença', icon: '✅' }
]

function StudentApp({ user }: { user: User }) {
  const { c, mode, toggle } = useTheme()
  const { logout } = useAuth()
  const [tab, setTab] = useState('workouts')

  const titles: Record<string, string> = {
    workouts: 'Meus Treinos',
    stretching: 'Alongamentos',
    presence: 'Confirmar Presença'
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={c.bgElevated}
      />
      <AppHeader
        title={titles[tab]}
        c={c}
        mode={mode}
        onToggleTheme={toggle}
        onLogout={logout}
        user={user}
      />
      <View style={{ flex: 1 }}>
        {tab === 'workouts' && <StudentWorkouts c={c} />}
        {tab === 'stretching' && <StudentStretching c={c} />}
        {tab === 'presence' && <StudentPresence c={c} userId={user.id} />}
      </View>
      <BottomTabBar tabs={STUDENT_TABS} active={tab} onChange={setTab} c={c} />
    </SafeAreaView>
  )
}

// ─── TEACHER APP ──────────────────────────────────────────────────────────────

const TEACHER_TABS: TabDef[] = [
  { key: 'workouts', label: 'Treinos', icon: '📋' },
  { key: 'stretching', label: 'Alongamentos', icon: '🧘' },
  { key: 'presence', label: 'Presença', icon: '📊' }
]

function TeacherApp({ user }: { user: User }) {
  const { c, mode, toggle } = useTheme()
  const { logout } = useAuth()
  const [tab, setTab] = useState('workouts')

  const titles: Record<string, string> = {
    workouts: 'Gerenciar Treinos',
    stretching: 'Alongamentos',
    presence: 'Controle de Presença'
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={c.bgElevated}
      />
      <AppHeader
        title={titles[tab]}
        subtitle="Área da Professora"
        c={c}
        mode={mode}
        onToggleTheme={toggle}
        onLogout={logout}
        user={user}
      />
      <View style={{ flex: 1 }}>
        {tab === 'workouts' && <TeacherWorkouts c={c} />}
        {tab === 'stretching' && <TeacherStretching c={c} />}
        {tab === 'presence' && <TeacherPresence c={c} />}
      </View>
      <BottomTabBar tabs={TEACHER_TABS} active={tab} onChange={setTab} c={c} />
    </SafeAreaView>
  )
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────

function Root() {
  const { user } = useAuth()
  if (!user) return <LoginScreen />
  if (user.role === 'teacher') return <TeacherApp user={user} />
  return <StudentApp user={user} />
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <Root />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
