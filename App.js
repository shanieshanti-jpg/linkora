import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform,
  Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { C, shadow } from './src/theme';
import { initialPosts, initialStories, initialUsers } from './src/data';
import { backendMode, supabase } from './src/supabase';

const STORE = '@linkora_state_v1';
const me = { id: 'me', name: 'Your Name', handle: '@yourname', avatar: 'https://i.pravatar.cc/150?img=5', bio: 'New here. Making connections on Linkora.' };

function Avatar({ uri, size = 42, ring = false }) {
  return <View style={[styles.avatarWrap, ring && styles.avatarRing, { width: size + (ring ? 5 : 0), height: size + (ring ? 5 : 0), borderRadius: (size + 5) / 2 }]}>
    <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.lilac }} />
  </View>;
}
function Icon({ name, color = C.ink, size = 21 }) {
  const glyphs = { home: '⌂', search: '⌕', plus: '+', chat: '▤', user: '◉', heart: '♡', heartFill: '♥', comment: '◯', send: '➤', bell: '♧', back: '‹', more: '•••', image: '▧', close: '×', check: '✓', settings: '⚙', camera: '◎', bookmark: '⌑' };
  return <Text style={{ color, fontSize: size, fontWeight: '700', lineHeight: size + 3 }}>{glyphs[name] || '•'}</Text>;
}
function Action({ children, onPress, style, disabled }) {
  return <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [style, pressed && { opacity: 0.72 }, disabled && { opacity: 0.5 }]}>{children}</Pressable>;
}
function Header({ title, right, onRight }) {
  return <View style={styles.header}><Text style={styles.brand}>{title}</Text>{right ? <Action onPress={onRight} style={styles.headerAction}>{right}</Action> : <View style={{ width: 34 }} />}</View>;
}

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState('Home');
  const [posts, setPosts] = useState(initialPosts);
  const [users, setUsers] = useState(initialUsers);
  const [stories, setStories] = useState(initialStories);
  const [profile, setProfile] = useState(me);
  const [signedIn, setSignedIn] = useState(false);
  const [authMode, setAuthMode] = useState('welcome');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [query, setQuery] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState(null);
  const [commentPost, setCommentPost] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [chatUser, setChatUser] = useState(null);
  const [messages, setMessages] = useState([
    { id: 'm1', userId: 'u1', text: 'Hey! Welcome to Linkora 👋', mine: false, time: '10:42' },
    { id: 'm2', userId: 'u1', text: 'Thanks! Happy to be here.', mine: true, time: '10:44' },
  ]);
  const [messageText, setMessageText] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORE);
        if (raw) {
          const saved = JSON.parse(raw);
          setPosts(saved.posts || initialPosts);
          setUsers(saved.users || initialUsers);
          setProfile(saved.profile || me);
          setSignedIn(!!saved.signedIn);
          setMessages(saved.messages || []);
        }
      } catch (e) { console.warn('Could not restore Linkora data', e); }
      finally { setLoaded(true); }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORE, JSON.stringify({ posts, users, profile, signedIn, messages })).catch(() => {});
  }, [loaded, posts, users, profile, signedIn, messages]);

  const userById = id => id === 'me' ? profile : users.find(u => u.id === id) || initialUsers[0];
  const visiblePosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...posts].filter(p => !q || p.text.toLowerCase().includes(q) || userById(p.userId).name.toLowerCase().includes(q));
  }, [posts, query, users, profile]);

  async function signIn() {
    if (!email.includes('@') || password.length < 6) return Alert.alert('Check your details', 'Enter a valid email and a password of at least 6 characters.');
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return Alert.alert('Sign in failed', error.message);
    }
    setSignedIn(true); setAuthMode('welcome');
  }
  async function signUp() {
    if (!fullName.trim() || !email.includes('@') || password.length < 6) return Alert.alert('Complete your details', 'Enter your name, a valid email and a password of at least 6 characters.');
    if (supabase) {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim() } } });
      if (error) return Alert.alert('Sign up failed', error.message);
    }
    setProfile({ ...me, name: fullName.trim(), handle: '@' + fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) });
    setSignedIn(true); setAuthMode('welcome');
    Alert.alert('Welcome to Linkora', supabase ? 'Check your email if confirmation is enabled.' : 'You are using local demo mode. Connect Supabase for real accounts.');
  }
  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setSignedIn(false); setAuthMode('welcome'); setTab('Home');
  }
  function toggleLike(id) {
    setPosts(prev => prev.map(p => p.id === id ? { ...p, liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) } : p));
  }
  function toggleFollow(id) {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, following: !u.following } : u));
  }
  async function chooseImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Permission needed', 'Allow photo access to attach media to your post.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsEditing: true, quality: 0.85 });
    if (!result.canceled) setPostImage(result.assets[0].uri);
  }
  function publishPost() {
    if (!postText.trim() && !postImage) return Alert.alert('Add something first', 'Write a caption or choose a photo/video.');
    setPosts(prev => [{ id: 'p' + Date.now(), userId: 'me', text: postText.trim(), image: postImage, time: 'now', likes: 0, liked: false, comments: [] }, ...prev]);
    setPostText(''); setPostImage(null); setComposeOpen(false); setTab('Home');
  }
  function addComment() {
    if (!commentText.trim() || !commentPost) return;
    setPosts(prev => prev.map(p => p.id === commentPost.id ? { ...p, comments: [...p.comments, { id: 'c' + Date.now(), name: profile.name, text: commentText.trim() }] } : p));
    setCommentText('');
  }
  function sendMessage() {
    if (!messageText.trim() || !chatUser) return;
    setMessages(prev => [...prev, { id: 'm' + Date.now(), userId: chatUser.id, text: messageText.trim(), mine: true, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setMessageText('');
  }

  if (!loaded) return <SafeAreaView style={styles.loading}><ActivityIndicator color={C.purple} size="large" /><Text style={styles.muted}>Preparing your Linkora space…</Text></SafeAreaView>;
  if (!signedIn) return <AuthScreen mode={authMode} setMode={setAuthMode} email={email} setEmail={setEmail} password={password} setPassword={setPassword} fullName={fullName} setFullName={setFullName} signIn={signIn} signUp={signUp} />;

  return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style="dark" />
    {chatUser ? <ChatScreen user={chatUser} messages={messages.filter(m => m.userId === chatUser.id)} value={messageText} onChange={setMessageText} onSend={sendMessage} onBack={() => setChatUser(null)} /> :
    <View style={{ flex: 1 }}>
      {tab === 'Home' && <><Header title="linkora" right={<Icon name="bell" color={C.ink} />} onRight={() => Alert.alert('Notifications', 'You are all caught up!')} /><ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.welcomeRow}><View><Text style={styles.hello}>Good day, {profile.name.split(' ')[0]} 👋</Text><Text style={styles.subheading}>Here’s what’s happening today.</Text></View><Avatar uri={profile.avatar} size={42} /></View>
        <StoryRail stories={stories} onAdd={() => { setComposeOpen(true); }} />
        <View style={styles.sectionRow}><Text style={styles.sectionTitle}>Your community</Text><Text style={styles.purpleSmall}>For you</Text></View>
        {posts.map(p => <PostCard key={p.id} post={p} user={userById(p.userId)} onLike={() => toggleLike(p.id)} onComment={() => setCommentPost(p)} onProfile={() => setTab('Profile')} />)}
        <Text style={styles.footerNote}>You’re all caught up for now ✨</Text>
      </ScrollView></>}
      {tab === 'Explore' && <><Header title="Explore" /><View style={styles.searchBox}><Icon name="search" color={C.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Search people and posts" placeholderTextColor={C.muted} style={styles.searchInput} /></View><ScrollView>{users.filter(u => !query || (u.name + u.handle).toLowerCase().includes(query.toLowerCase())).map(u => <View key={u.id} style={styles.personRow}><Avatar uri={u.avatar} /><View style={{ flex: 1 }}><Text style={styles.personName}>{u.name}</Text><Text style={styles.muted}>{u.handle}</Text></View><Action onPress={() => toggleFollow(u.id)} style={[styles.followBtn, u.following && styles.followingBtn]}><Text style={[styles.followText, u.following && { color: C.purple }]}>{u.following ? 'Following' : 'Follow'}</Text></Action></View>)}<Text style={styles.sectionTitle}>Discover posts</Text>{visiblePosts.map(p => <PostCard key={p.id} post={p} user={userById(p.userId)} onLike={() => toggleLike(p.id)} onComment={() => setCommentPost(p)} />)}</ScrollView></>}
      {tab === 'Create' && <CreateLanding onCreate={() => setComposeOpen(true)} onPhoto={() => { setComposeOpen(true); chooseImage(); }} />}
      {tab === 'Inbox' && <><Header title="Messages" right={<Icon name="more" />} onRight={() => Alert.alert('Messages', 'Your conversations are shown here.')} /><Text style={styles.inboxIntro}>Stay close to your people.</Text>{users.map(u => <Action key={u.id} onPress={() => setChatUser(u)} style={styles.personRow}><Avatar uri={u.avatar} /><View style={{ flex: 1 }}><Text style={styles.personName}>{u.name}</Text><Text style={styles.muted}>Tap to open conversation</Text></View><Icon name="send" color={C.purple} /></Action>)}</>}
      {tab === 'Profile' && <ProfileScreen profile={profile} posts={posts.filter(p => p.userId === 'me')} onEdit={() => Alert.alert('Edit profile', 'Profile editing will be enabled when the production profile service is connected.')} onSettings={() => Alert.alert('Settings', 'Linkora is currently running in ' + backendMode + '.', [{ text: 'OK' }, { text: 'Sign out', style: 'destructive', onPress: signOut }])} />}
      <View style={styles.tabBar}>
        {[['Home','home'],['Explore','search'],['Create','plus'],['Inbox','chat'],['Profile','user']].map(([label,icon]) => <Action key={label} onPress={() => label === 'Create' ? setComposeOpen(true) : setTab(label)} style={styles.tabItem}><View style={[styles.tabIcon, tab === label && styles.tabIconActive]}><Icon name={icon} color={tab === label ? C.purple : C.muted} size={23} /></View><Text style={[styles.tabLabel, tab === label && styles.tabLabelActive]}>{label}</Text></Action>)}
      </View>
    </View>}
    <Modal visible={composeOpen} animationType="slide" transparent onRequestClose={() => setComposeOpen(false)}><View style={styles.modalShade}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalCard}><View style={styles.modalHead}><Text style={styles.modalTitle}>Create a post</Text><Action onPress={() => setComposeOpen(false)}><Icon name="close" size={27} /></Action></View><TextInput value={postText} onChangeText={setPostText} multiline placeholder="What would you like to share?" placeholderTextColor={C.muted} style={styles.composeInput} /><Action onPress={chooseImage} style={styles.mediaButton}><Icon name="image" color={C.purple} /><Text style={styles.mediaText}>Add photo or video</Text></Action>{postImage && <Image source={{ uri: postImage }} style={styles.previewImage} />}<Action onPress={publishPost} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Share with community</Text></Action></KeyboardAvoidingView></View></Modal>
    <Modal visible={!!commentPost} animationType="slide" transparent onRequestClose={() => setCommentPost(null)}><View style={styles.modalShade}><View style={styles.modalCard}><View style={styles.modalHead}><Text style={styles.modalTitle}>Comments</Text><Action onPress={() => setCommentPost(null)}><Icon name="close" size={27} /></Action></View><ScrollView style={{ maxHeight: 300 }}>{(commentPost?.comments || []).map(c => <View key={c.id} style={styles.commentLine}><Text style={styles.personName}>{c.name}</Text><Text style={styles.bodyText}>{c.text}</Text></View>)}{!commentPost?.comments?.length && <Text style={styles.muted}>Be the first to comment.</Text>}</ScrollView><View style={styles.commentComposer}><TextInput value={commentText} onChangeText={setCommentText} placeholder="Write a comment…" style={styles.commentInput} /><Action onPress={addComment} style={styles.sendButton}><Icon name="send" color={C.white} size={17} /></Action></View></View></View></Modal>
  </SafeAreaView>;
}

function AuthScreen({ mode, setMode, email, setEmail, password, setPassword, fullName, setFullName, signIn, signUp }) {
  return <SafeAreaView style={styles.authSafe}><ExpoStatusBar style="dark" /><View style={styles.authContent}><View style={styles.logoMark}><Text style={styles.logoGlyph}>L</Text></View><Text style={styles.authBrand}>linkora</Text><Text style={styles.authTag}>Connect. Share. Belong.</Text>
    {mode === 'welcome' ? <><Text style={styles.authTitle}>Your people. Your place.</Text><Text style={styles.authCopy}>A fresh space to share moments, discover ideas and build real connections.</Text><Action style={styles.primaryButton} onPress={() => setMode('signup')}><Text style={styles.primaryButtonText}>Create an account</Text></Action><Action style={styles.secondaryButton} onPress={() => setMode('login')}><Text style={styles.secondaryText}>I already have an account</Text></Action></> :
    <><Text style={styles.authTitle}>{mode === 'signup' ? 'Join the community' : 'Welcome back'}</Text>{mode === 'signup' && <TextInput value={fullName} onChangeText={setFullName} placeholder="Full name" style={styles.authInput} placeholderTextColor={C.muted} />}<TextInput value={email} onChangeText={setEmail} placeholder="Email address" autoCapitalize="none" keyboardType="email-address" style={styles.authInput} placeholderTextColor={C.muted} /><TextInput value={password} onChangeText={setPassword} placeholder="Password (6+ characters)" secureTextEntry style={styles.authInput} placeholderTextColor={C.muted} /><Action style={styles.primaryButton} onPress={mode === 'signup' ? signUp : signIn}><Text style={styles.primaryButtonText}>{mode === 'signup' ? 'Create account' : 'Sign in'}</Text></Action><Action onPress={() => setMode(mode === 'signup' ? 'login' : 'signup')} style={{ padding: 16 }}><Text style={styles.secondaryText}>{mode === 'signup' ? 'Already a member? Sign in' : 'New to Linkora? Create an account'}</Text></Action><Action onPress={() => setMode('welcome')}><Text style={styles.muted}>Back</Text></Action></>}
    <Text style={styles.authFoot}>Free to join · Made for connection</Text></View></SafeAreaView>;
}
function StoryRail({ stories, onAdd }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRail}>{stories.map(s => <Action key={s.id} onPress={() => s.own ? onAdd() : Alert.alert(s.name + "'s story", 'Story viewing will be connected to the live story service in the production backend.')} style={styles.storyItem}><View style={{ position: 'relative' }}><Avatar uri={s.avatar} size={58} ring={!s.own} />{s.own && <View style={styles.storyPlus}><Text style={{ color: C.white, fontWeight: '800' }}>+</Text></View>}</View><Text style={styles.storyName}>{s.name}</Text></Action>)}</ScrollView>;
}
function PostCard({ post, user, onLike, onComment, onProfile }) {
  return <View style={styles.postCard}><View style={styles.postHead}><Action onPress={onProfile}><Avatar uri={user.avatar} size={40} /></Action><View style={{ flex: 1, marginLeft: 10 }}><Text style={styles.personName}>{user.name}</Text><Text style={styles.muted}>{user.handle} · {post.time}</Text></View><Icon name="more" color={C.muted} /></View>{!!post.text && <Text style={styles.postText}>{post.text}</Text>}{!!post.image && <Image source={{ uri: post.image }} style={styles.postImage} resizeMode="cover" />}{!post.image && <View style={styles.textPostAccent}><Text style={styles.textPostQuote}>“</Text><Text style={styles.textPostContent}>{post.text}</Text></View>}<View style={styles.postActions}><Action onPress={onLike} style={styles.actionGroup}><Icon name={post.liked ? 'heartFill' : 'heart'} color={post.liked ? C.red : C.ink} size={23} /><Text style={styles.actionCount}>{post.likes}</Text></Action><Action onPress={onComment} style={styles.actionGroup}><Icon name="comment" color={C.ink} /><Text style={styles.actionCount}>{post.comments.length}</Text></Action><Action onPress={() => Alert.alert('Share post', 'Sharing will be available when the Android share integration is enabled.')} style={styles.actionGroup}><Icon name="send" color={C.ink} /></Action><View style={{ flex: 1 }} /><Icon name="bookmark" color={C.muted} /></View></View>;
}
function CreateLanding({ onCreate, onPhoto }) {
  return <View style={styles.createPage}><View style={styles.createOrb}><Text style={styles.createOrbText}>✦</Text></View><Text style={styles.createTitle}>Your story starts here.</Text><Text style={styles.createCopy}>Share a thought, a photo or a moment with your Linkora community.</Text><Action onPress={onCreate} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Write a post</Text></Action><Action onPress={onPhoto} style={styles.secondaryButton}><Text style={styles.secondaryText}>Add a photo or video</Text></Action></View>;
}
function ProfileScreen({ profile, posts, onEdit, onSettings }) {
  return <ScrollView><Header title="Profile" right={<Icon name="settings" />} onRight={onSettings} /><View style={styles.profileTop}><Avatar uri={profile.avatar} size={88} /><Text style={styles.profileName}>{profile.name}</Text><Text style={styles.muted}>{profile.handle}</Text><Text style={styles.profileBio}>{profile.bio}</Text><View style={styles.statsRow}><Stat value={String(posts.length)} label="Posts" /><Stat value="128" label="Followers" /><Stat value="96" label="Following" /></View><Action onPress={onEdit} style={styles.editButton}><Text style={styles.editText}>Edit profile</Text></Action></View><Text style={styles.sectionTitle}>Your posts</Text>{posts.length ? posts.map(p => <PostCard key={p.id} post={p} user={profile} onLike={() => {}} onComment={() => Alert.alert('Comments', 'Open a post from Home to view its comments.')} />) : <Text style={styles.emptyText}>Your posts will appear here when you share them.</Text>}</ScrollView>;
}
function Stat({ value, label }) { return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.muted}>{label}</Text></View>; }
function ChatScreen({ user, messages, value, onChange, onSend, onBack }) {
  return <View style={{ flex: 1 }}><View style={styles.chatHeader}><Action onPress={onBack}><Icon name="back" size={34} color={C.purple} /></Action><Avatar uri={user.avatar} size={38} /><View style={{ flex: 1 }}><Text style={styles.personName}>{user.name}</Text><Text style={styles.muted}>Linkora member</Text></View></View><ScrollView contentContainerStyle={styles.chatMessages}>{messages.map(m => <View key={m.id} style={[styles.bubble, m.mine ? styles.myBubble : styles.theirBubble]}><Text style={[styles.bubbleText, m.mine && { color: C.white }]}>{m.text}</Text><Text style={[styles.bubbleTime, m.mine && { color: '#E7E4FF' }]}>{m.time}</Text></View>)}</ScrollView><View style={styles.commentComposer}><TextInput value={value} onChangeText={onChange} placeholder="Write a message…" style={styles.commentInput} /><Action onPress={onSend} style={styles.sendButton}><Icon name="send" color={C.white} size={17} /></Action></View></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.soft, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: C.soft },
  muted: { color: C.muted, fontSize: 12 },
  header: { height: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.soft },
  brand: { color: C.ink, fontSize: 27, fontWeight: '900', letterSpacing: -1.2 },
  headerAction: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  welcomeRow: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hello: { color: C.ink, fontSize: 19, fontWeight: '800' },
  subheading: { color: C.muted, fontSize: 12, marginTop: 4 },
  avatarWrap: { alignItems: 'center', justifyContent: 'center' },
  avatarRing: { borderWidth: 2.5, borderColor: C.purple, padding: 2 },
  storyRail: { paddingHorizontal: 16, paddingBottom: 18, gap: 16 },
  storyItem: { alignItems: 'center', width: 68, gap: 6 },
  storyName: { color: C.muted, fontSize: 11 },
  storyPlus: { position: 'absolute', right: -1, bottom: -1, backgroundColor: C.purple, width: 21, height: 21, borderRadius: 11, borderWidth: 2, borderColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  sectionRow: { paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: C.ink, fontSize: 16, fontWeight: '800', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10 },
  purpleSmall: { color: C.purple, fontSize: 12, fontWeight: '700' },
  postCard: { backgroundColor: C.white, marginHorizontal: 12, marginBottom: 13, borderRadius: 20, padding: 14, ...shadow },
  postHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  personName: { color: C.ink, fontSize: 13, fontWeight: '800' },
  postText: { color: C.ink, fontSize: 14, lineHeight: 21, marginBottom: 12 },
  postImage: { width: '100%', height: 220, borderRadius: 14, backgroundColor: C.lilac },
  textPostAccent: { backgroundColor: C.lilac, padding: 18, borderRadius: 14, minHeight: 100, justifyContent: 'center' },
  textPostQuote: { color: C.purple, fontSize: 42, fontWeight: '900', height: 35 },
  textPostContent: { color: C.ink, fontSize: 15, lineHeight: 23, fontWeight: '600' },
  postActions: { flexDirection: 'row', alignItems: 'center', paddingTop: 13, gap: 20 },
  actionGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionCount: { color: C.muted, fontSize: 12, fontWeight: '600' },
  footerNote: { textAlign: 'center', color: C.muted, padding: 24, fontSize: 12 },
  tabBar: { height: 68, backgroundColor: C.white, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 5 },
  tabItem: { alignItems: 'center', justifyContent: 'center', minWidth: 56, gap: 1 },
  tabIcon: { width: 40, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
  tabIconActive: { backgroundColor: C.lilac },
  tabLabel: { color: C.muted, fontSize: 10, fontWeight: '600' },
  tabLabelActive: { color: C.purple, fontWeight: '800' },
  searchBox: { marginHorizontal: 16, marginVertical: 12, paddingHorizontal: 14, height: 46, backgroundColor: C.white, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, color: C.ink, fontSize: 14 },
  personRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 13, gap: 11, backgroundColor: C.white, marginHorizontal: 12, marginBottom: 8, borderRadius: 15 },
  followBtn: { backgroundColor: C.purple, borderRadius: 11, paddingHorizontal: 15, paddingVertical: 9 },
  followingBtn: { backgroundColor: C.lilac },
  followText: { color: C.white, fontSize: 11, fontWeight: '800' },
  inboxIntro: { color: C.muted, paddingHorizontal: 20, paddingBottom: 12, fontSize: 13 },
  createPage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, backgroundColor: C.soft },
  createOrb: { width: 100, height: 100, borderRadius: 32, backgroundColor: C.lilac, alignItems: 'center', justifyContent: 'center', marginBottom: 25 },
  createOrbText: { color: C.purple, fontSize: 54 },
  createTitle: { color: C.ink, fontSize: 23, fontWeight: '900' },
  createCopy: { color: C.muted, fontSize: 14, textAlign: 'center', lineHeight: 22, marginTop: 10, marginBottom: 24 },
  primaryButton: { backgroundColor: C.purple, minHeight: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, width: '100%', marginTop: 10 },
  primaryButtonText: { color: C.white, fontSize: 14, fontWeight: '800' },
  secondaryButton: { borderWidth: 1, borderColor: C.line, backgroundColor: C.white, minHeight: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, width: '100%', marginTop: 10 },
  secondaryText: { color: C.purple, fontWeight: '800', fontSize: 13 },
  profileTop: { alignItems: 'center', paddingTop: 22, paddingBottom: 18, backgroundColor: C.white, marginHorizontal: 12, borderRadius: 20, ...shadow },
  profileName: { color: C.ink, fontSize: 21, fontWeight: '900', marginTop: 10 },
  profileBio: { color: C.muted, fontSize: 13, marginTop: 8, paddingHorizontal: 25, textAlign: 'center' },
  statsRow: { flexDirection: 'row', width: '85%', justifyContent: 'space-around', marginTop: 20 },
  stat: { alignItems: 'center', gap: 3 },
  statValue: { color: C.ink, fontWeight: '900', fontSize: 17 },
  editButton: { borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 38, marginTop: 18 },
  editText: { color: C.purple, fontWeight: '800', fontSize: 12 },
  emptyText: { color: C.muted, textAlign: 'center', padding: 30, fontSize: 13 },
  modalShade: { flex: 1, backgroundColor: '#17152B77', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28, maxHeight: '88%' },
  modalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  modalTitle: { color: C.ink, fontSize: 18, fontWeight: '900' },
  composeInput: { minHeight: 125, color: C.ink, fontSize: 15, textAlignVertical: 'top', padding: 14, backgroundColor: C.soft, borderRadius: 14 },
  mediaButton: { flexDirection: 'row', gap: 9, alignItems: 'center', padding: 14, marginTop: 10 },
  mediaText: { color: C.purple, fontSize: 13, fontWeight: '700' },
  previewImage: { height: 150, width: '100%', borderRadius: 13, marginTop: 5 },
  commentLine: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line, gap: 4 },
  bodyText: { color: C.ink, fontSize: 13 },
  commentComposer: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 12 },
  commentInput: { flex: 1, backgroundColor: C.soft, borderRadius: 22, paddingHorizontal: 15, paddingVertical: 11, color: C.ink, fontSize: 13 },
  sendButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' },
  authSafe: { flex: 1, backgroundColor: C.soft, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  authContent: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  logoMark: { width: 68, height: 68, borderRadius: 23, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-7deg' }] },
  logoGlyph: { color: C.white, fontSize: 42, fontWeight: '900' },
  authBrand: { color: C.ink, fontSize: 34, fontWeight: '900', letterSpacing: -1.5, marginTop: 13 },
  authTag: { color: C.purple, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: 3 },
  authTitle: { color: C.ink, fontSize: 24, fontWeight: '900', marginTop: 42, textAlign: 'center' },
  authCopy: { color: C.muted, fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 10, marginBottom: 22 },
  authInput: { width: '100%', backgroundColor: C.white, borderRadius: 14, minHeight: 50, paddingHorizontal: 15, marginTop: 11, color: C.ink, borderWidth: 1, borderColor: C.line },
  authFoot: { color: C.muted, fontSize: 11, marginTop: 34 },
  chatHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: C.white, borderBottomWidth: 1, borderBottomColor: C.line },
  chatMessages: { flexGrow: 1, justifyContent: 'flex-end', padding: 16, gap: 10 },
  bubble: { maxWidth: '82%', padding: 12, borderRadius: 16 },
  myBubble: { backgroundColor: C.purple, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  theirBubble: { backgroundColor: C.white, alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  bubbleText: { color: C.ink, fontSize: 14, lineHeight: 20 },
  bubbleTime: { color: C.muted, fontSize: 9, marginTop: 5, alignSelf: 'flex-end' },
});
