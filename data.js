export const initialUsers = [
  { id: 'u1', name: 'Amina K.', handle: '@aminak', avatar: 'https://i.pravatar.cc/150?img=47', bio: 'Finding beauty in everyday moments ✨', following: false },
  { id: 'u2', name: 'David M.', handle: '@davidcreates', avatar: 'https://i.pravatar.cc/150?img=12', bio: 'Creator • Photography • Good energy', following: true },
  { id: 'u3', name: 'Joy N.', handle: '@joynotes', avatar: 'https://i.pravatar.cc/150?img=44', bio: 'Sharing little things that matter 🌿', following: false },
  { id: 'u4', name: 'Brian O.', handle: '@brianontheroad', avatar: 'https://i.pravatar.cc/150?img=60', bio: 'Exploring one place at a time', following: true },
];

export const initialPosts = [
  { id: 'p1', userId: 'u1', text: 'A little reminder to slow down, breathe, and appreciate how far you have come. 💜', image: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1000', time: '18 min', likes: 128, liked: false, comments: [{ id: 'c1', name: 'David M.', text: 'Needed this today!' }, { id: 'c2', name: 'Joy N.', text: 'Beautiful reminder 💜' }] },
  { id: 'p2', userId: 'u2', text: 'Weekend scenes. There is always something new to discover when you take the long way. 📸', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1000', time: '1 hr', likes: 86, liked: true, comments: [{ id: 'c3', name: 'Amina K.', text: 'This view!' }] },
  { id: 'p3', userId: 'u3', text: 'What is one small win you are celebrating this week? I want to hear yours. 👇', image: null, time: '3 hrs', likes: 42, liked: false, comments: [] },
];

export const initialStories = [
  { id: 's0', name: 'Your story', avatar: 'https://i.pravatar.cc/150?img=5', own: true },
  { id: 's1', name: 'Amina', avatar: 'https://i.pravatar.cc/150?img=47' },
  { id: 's2', name: 'David', avatar: 'https://i.pravatar.cc/150?img=12' },
  { id: 's3', name: 'Joy', avatar: 'https://i.pravatar.cc/150?img=44' },
  { id: 's4', name: 'Brian', avatar: 'https://i.pravatar.cc/150?img=60' },
];
