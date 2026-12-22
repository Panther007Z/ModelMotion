
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

export const SUPABASE_URL = 'https://kxkcvqisclswzfwanjlu.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_WMoevmyArYOmQBQSUnjT0Q_6I9qMIo_';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// ==========================================
// AUTHENTICATION FUNCTIONS
// ==========================================

export async function getSessionUser() {
  try {
    const {
      data: { session },
      error
    } = await supabase.auth.getSession();

    if (error) {
      console.error('Session error:', error);
      return null;
    }

    return session?.user || null;
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
}

export async function getLoggedInUserEmail() {
  const user = await getSessionUser();
  return user?.email || null;
}

export async function getLoggedInUserName() {
  const user = await getSessionUser();

  if (!user) return null;

  return (
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    null
  );
}

// ==========================================
// ACCOUNT BUTTON UI
// ==========================================

export async function updateAccountUI(userOverride = undefined) {
  const accountBtn = document.getElementById('accountTriggerBtn');

  if (!accountBtn) return;

  const user = userOverride === undefined
    ? await getSessionUser()
    : userOverride;

  if (user) {
    const displayName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'User';

    const initials = displayName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const accent =
      getComputedStyle(document.documentElement)
        .getPropertyValue('--accent')
        .trim() ||
      getComputedStyle(document.documentElement)
        .getPropertyValue('--red')
        .trim() ||
      '#e10600';

    accountBtn.className = 'icon-circle-btn active-account';
    accountBtn.style.background = accent;
    accountBtn.style.borderColor = 'rgba(255,255,255,0.35)';
    accountBtn.style.color = '#fff';
    accountBtn.style.fontWeight = '800';
    accountBtn.style.fontSize = '0.75rem';
    accountBtn.style.letterSpacing = '0.02em';
    accountBtn.style.boxShadow =
      `0 0 16px color-mix(in srgb, ${accent} 40%, transparent)`;

    accountBtn.textContent = initials || 'U';
    accountBtn.title = `Signed in as ${user.email || displayName}`;
    accountBtn.setAttribute(
      'aria-label',
      `Account settings. Signed in as ${user.email || displayName}`
    );
  } else {
    accountBtn.className = 'icon-circle-btn';

    accountBtn.style.background = '';
    accountBtn.style.borderColor = '';
    accountBtn.style.color = '';
    accountBtn.style.fontWeight = '';
    accountBtn.style.fontSize = '';
    accountBtn.style.letterSpacing = '';
    accountBtn.style.boxShadow = '';

    accountBtn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24"
        fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round"
        stroke-linejoin="round" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    `;

    accountBtn.title = 'Account / Sign In';
    accountBtn.setAttribute('aria-label', 'Account / Sign In');
  }
}

// ==========================================
// RECENTLY VIEWED — SUPABASE
// ==========================================

async function getAuthenticatedUser() {
  try {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      console.error('Could not retrieve authenticated user:', error);
      return null;
    }

    return data?.user || null;
  } catch (error) {
    console.error('Authentication lookup failed:', error);
    return null;
  }
}


/* -------------------------------------------------------
   INSPECTION VIEWS — ACCOUNT-SYNCED USER METADATA
------------------------------------------------------- */

const INSPECTION_VIEW_KEY = 'mm_inspection_views';
const MAX_INSPECTION_VIEWS = 12;

export async function getInspectionBookmarks() {
  const user = await getAuthenticatedUser();
  if (!user) return [];
  const saved = user.user_metadata?.[INSPECTION_VIEW_KEY];
  return Array.isArray(saved)
    ? saved.filter(item =>
        item &&
        typeof item.id === 'string' &&
        typeof item.modelId === 'string' &&
        item.snapshot &&
        typeof item.snapshot === 'object'
      ).slice(0, MAX_INSPECTION_VIEWS)
    : [];
}

export async function saveInspectionBookmark(bookmark) {
  if (
    !bookmark ||
    typeof bookmark.id !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,80}$/.test(bookmark.id) ||
    typeof bookmark.modelId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(bookmark.modelId) ||
    typeof bookmark.name !== 'string' ||
    !bookmark.name.trim() ||
    !bookmark.snapshot ||
    typeof bookmark.snapshot !== 'object'
  ) {
    return { success: false, signedIn: false, error: new Error('Invalid inspection view.') };
  }

  const user = await getAuthenticatedUser();
  if (!user) return { success: false, signedIn: false, error: null };

  try {
    const current = await getInspectionBookmarks();
    const clean = {
      id: bookmark.id,
      modelId: bookmark.modelId,
      name: bookmark.name.trim().slice(0, 60),
      createdAt: bookmark.createdAt || new Date().toISOString(),
      snapshot: bookmark.snapshot
    };
    if (JSON.stringify(clean).length > 6000) {
      throw new Error('This inspection view is too large to store in account metadata.');
    }
    const next = [clean, ...current.filter(item => item.id !== clean.id)]
      .slice(0, MAX_INSPECTION_VIEWS);
    const { data, error } = await supabase.auth.updateUser({
      data: { [INSPECTION_VIEW_KEY]: next }
    });
    if (error) throw error;
    return {
      success: true,
      signedIn: true,
      bookmarks: data?.user?.user_metadata?.[INSPECTION_VIEW_KEY] || next
    };
  } catch (error) {
    console.error('Could not save inspection view:', error);
    return { success: false, signedIn: true, error };
  }
}

export async function deleteInspectionBookmark(bookmarkId) {
  if (typeof bookmarkId !== 'string') {
    return { success: false, signedIn: false, error: new Error('Invalid inspection view ID.') };
  }
  const user = await getAuthenticatedUser();
  if (!user) return { success: false, signedIn: false, error: null };
  try {
    const current = await getInspectionBookmarks();
    const next = current.filter(item => item.id !== bookmarkId);
    const { error } = await supabase.auth.updateUser({
      data: { [INSPECTION_VIEW_KEY]: next }
    });
    if (error) throw error;
    return { success: true, signedIn: true, bookmarks: next };
  } catch (error) {
    console.error('Could not delete inspection view:', error);
    return { success: false, signedIn: true, error };
  }
}

export async function recordRecentlyViewed(modelId) {
  if (
    typeof modelId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(modelId)
  ) {
    return {
      success: false,
      signedIn: false,
      error: 'Invalid model ID.'
    };
  }

  const user = await getAuthenticatedUser();

  if (!user) {
    return {
      success: false,
      signedIn: false,
      error: null
    };
  }

  try {
    const { error } = await supabase
      .from('recently_viewed')
      .upsert(
        {
          user_id: user.id,
          model_id: modelId,
          viewed_at: new Date().toISOString()
        },
        {
          onConflict: 'user_id,model_id'
        }
      );

    if (error) throw error;

    return {
      success: true,
      signedIn: true,
      error: null
    };
  } catch (error) {
    console.error('Could not save recently viewed model:', error);

    return {
      success: false,
      signedIn: true,
      error
    };
  }
}

export async function getRecentlyViewed(limit = 4) {
  const safeLimit = Math.max(
    1,
    Math.min(20, Math.floor(Number(limit) || 4))
  );

  const user = await getAuthenticatedUser();

  if (!user) return [];

  try {
    const { data, error } = await supabase
      .from('recently_viewed')
      .select('model_id, viewed_at')
      .eq('user_id', user.id)
      .order('viewed_at', { ascending: false })
      .limit(safeLimit);

    if (error) throw error;

    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Could not load recently viewed models:', error);
    return [];
  }
}

export async function clearRecentlyViewed() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return {
      success: false,
      signedIn: false,
      error: null
    };
  }

  try {
    const { error } = await supabase
      .from('recently_viewed')
      .delete()
      .eq('user_id', user.id);

    if (error) throw error;

    return {
      success: true,
      signedIn: true,
      error: null
    };
  } catch (error) {
    console.error('Could not clear recently viewed models:', error);

    return {
      success: false,
      signedIn: true,
      error
    };
  }
}

// ==========================================
// ACCOUNT NAVIGATION
// ==========================================

export async function handleAccountClick() {
  window.location.href = 'account.html';
}

// ==========================================
// AUTHENTICATION STATE LISTENER
// ==========================================

supabase.auth.onAuthStateChange((event, session) => {
  queueMicrotask(() => {
    updateAccountUI(session?.user ?? null);
  });

  console.log('ModelMotion auth event:', event);
});

// ==========================================
// INITIALIZATION
// ==========================================

async function initializeAuth() {
  await updateAccountUI();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeAuth);
} else {
  initializeAuth();
}

// ==========================================
// GLOBAL ACCESS
// ==========================================

window.mmAuth = {
  supabase,
  getSessionUser,
  getLoggedInUserEmail,
  getLoggedInUserName,
  updateAccountUI,
  handleAccountClick,
  recordRecentlyViewed,
  getRecentlyViewed,
  clearRecentlyViewed
};
