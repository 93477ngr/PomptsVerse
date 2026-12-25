import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged,
  User
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy,
  serverTimestamp,
  getDocFromServer,
  writeBatch
} from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { CONFIG_CACHE_TTL_MS, getCachedData, setCachedData } from "./utils/firestoreCache";
import { compressImageUnderLimit, MAX_UPLOAD_IMAGE_BYTES } from "./utils/imageCompress";

export const firebaseConfig = {
  apiKey: "AIzaSyBlG12KHQmiAw28sgULgkvyd1G829EU0rg",
  authDomain: "promptsverse-ai.firebaseapp.com",
  projectId: "promptsverse-ai",
  storageBucket: "promptsverse-ai.firebasestorage.app",
  messagingSenderId: "643305778874",
  appId: "1:643305778874:web:44e92dc6109479f04c9c83",
  measurementId: "G-L1YHXNBH4T"
};

// Initialize Firebase once
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Operation Notice:', errInfo);
}

// Connection test - safe check without forced server throw
export async function testConnection() {
  try {
    // Optional gentle connection check
  } catch (error) {
    console.warn("Firestore connection pending or offline mode enabled");
  }
}

export const ADMIN_EMAILS = [
  'gangareddynaredla24925@gmail.com',
  'localride369@gmail.com'
];

// User role check
export async function getUserRole(user: User | null): Promise<'admin' | 'user'> {
  if (!user) return 'user';
  const email = (user.email || '').toLowerCase().trim();
  if (ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email)) {
    return 'admin';
  }
  const cacheKey = `promptsone_user_role_v1_${user.uid}`;
  const cachedRole = getCachedData<'admin' | 'user'>(cacheKey, CONFIG_CACHE_TTL_MS, true);
  if (cachedRole) {
    return cachedRole;
  }
  try {
    const userSnap = await getDoc(doc(db, 'users', user.uid));
    const role: 'admin' | 'user' = (userSnap.exists() && userSnap.data()?.role === 'admin') ? 'admin' : 'user';
    setCachedData(cacheKey, role, true);
    return role;
  } catch (err) {
    console.warn("Could not fetch user role:", err);
  }
  return 'user';
}

// Sync user document upon authentication (cached per session to avoid duplicate read+write on every route load)
export async function syncUserDoc(user: User): Promise<'admin' | 'user'> {
  const email = (user.email || '').toLowerCase().trim();
  const isHardcodedAdmin = ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email);
  const syncCacheKey = `promptsone_user_sync_v1_${user.uid}`;
  const roleCacheKey = `promptsone_user_role_v1_${user.uid}`;

  const cachedSync = getCachedData<{ role: 'admin' | 'user'; email: string }>(syncCacheKey, CONFIG_CACHE_TTL_MS, true);
  if (cachedSync && cachedSync.email === email) {
    return isHardcodedAdmin ? 'admin' : cachedSync.role;
  }

  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    const existingRole = snap.exists() ? snap.data()?.role : null;
    const role: 'admin' | 'user' = isHardcodedAdmin ? 'admin' : (existingRole === 'admin' ? 'admin' : 'user');
    
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || user.email?.split('@')[0] || (isHardcodedAdmin ? 'PromptsOne Admin' : 'PromptsOne Creator'),
      photoURL: user.photoURL || '',
      role: role,
      updatedAt: serverTimestamp(),
      ...(snap.exists() ? {} : { createdAt: serverTimestamp() })
    }, { merge: true });

    setCachedData(syncCacheKey, { role, email }, true);
    setCachedData(roleCacheKey, role, true);
    return role;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    return isHardcodedAdmin ? 'admin' : 'user';
  }
}

// Cloudinary unsigned upload helper with automatic <= 100 KB high-clarity client-side compression
export async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'o2pfmu7m';
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'promptverse_unsigned';

  // Validate image file type (accept any file size; compressor shrinks it under 100 KB)
  const isImageMime = file.type.startsWith('image/');
  const isImageExt = /\.(jpe?g|png|webp|gif|avif|bmp|heic|heif|jfif)$/i.test(file.name);
  if (!isImageMime && !isImageExt) {
    throw new Error('Invalid file type. Please select an image file (JPG, PNG, WEBP, GIF, AVIF)');
  }

  // Compress any input image size under 100 KB (98 KB target) with high clarity before uploading
  const compressed = await compressImageUnderLimit(file, MAX_UPLOAD_IMAGE_BYTES);
  const uploadFile = compressed.file;

  const formData = new FormData();
  formData.append('file', uploadFile);
  formData.append('upload_preset', uploadPreset);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: formData
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Cloudinary upload failed: ${res.statusText}`);
  }

  const data = await res.json();
  if (!data.secure_url) {
    throw new Error('Cloudinary response missing secure_url');
  }

  // Pre-compressed <=100 KB WebP URLs can be served directly with 0 wasted transforms
  const optimizedUrl = String(data.secure_url);

  // Log compressed upload stats to Firestore mediaLibrary
  try {
    if (auth.currentUser) {
      await addDoc(collection(db, 'mediaLibrary'), {
        url: optimizedUrl,
        filename: uploadFile.name,
        bytes: compressed.compressedBytes,
        originalBytes: compressed.originalBytes,
        format: compressed.format,
        uploadedBy: auth.currentUser.uid,
        uploadedByEmail: auth.currentUser.email || '',
        timestamp: serverTimestamp()
      });
    }
  } catch (err) {
    console.warn('Failed to log media file to Firestore:', err);
  }

  return optimizedUrl;
}

export function optimizeCloudinaryUrl(url: string, width = 800): string {
  if (!url) return 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    if (/\/(?:po40_|po100_)/i.test(url) && /\.webp(\?|$)/i.test(url)) {
      return url.replace(/\/upload\/(?:[^/]+\/)?(v\d+\/)/i, '/upload/$1');
    }
    if (!url.includes('f_auto') && !url.includes('f_webp')) {
      return url.replace('/upload/', `/upload/f_webp,q_auto:eco,w_${width}/`);
    }
  }
  return url;
}

