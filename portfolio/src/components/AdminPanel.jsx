import React, { useState, useEffect, useCallback } from 'react';
import './AdminPanel.css';

const SECTIONS = [
  { id: 'overview', label: 'Overview', type: 'overview', subtitle: 'Manage your entire portfolio from one place' },
  { id: 'socialMediaItems', label: 'Social Media Post', type: 'category', subtitle: 'Manage Instagram and social media creatives' },
  { id: 'thumbnailItems', label: 'Thumbnails', type: 'category', subtitle: 'Manage YouTube thumbnail designs' },
  { id: 'printMediaItems', label: 'Print Media', type: 'category', subtitle: 'Slot 1: Brochure, Slot 2-3: Book Covers, Slot 4: Magazine Cover' },
  { id: 'posterItems', label: 'Posters', type: 'category', subtitle: 'Manage campaign and event posters' },
  { id: 'aiDesignItems', label: 'AI Designs', type: 'category', subtitle: 'Manage AI-generated concepts and artwork' },
  { id: 'contact', label: 'Contact', type: 'contact', subtitle: 'Manage WhatsApp, Email, Instagram, and LinkedIn details' }
];

const CATEGORIES = SECTIONS.filter((s) => s.type === 'category');

const DEFAULT_CONTACT = {
  email: 'aryansonkar03289@gmail.com',
  phone: '+91 90269 02613',
  whatsapp: '919026902613',
  instagram: 'https://www.instagram.com/arys.graphix',
  instagramHandle: '@arys.graphix',
  linkedin: 'https://www.linkedin.com/in/aryan-sonkar',
  linkedinName: 'Aryan Sonkar'
};

const getPrintMediaSlotLabel = (index) => {
  if (index === 0) return 'Brochure';
  if (index === 1) return 'Book Cover 1';
  if (index === 2) return 'Book Cover 2';
  if (index === 3) return 'Magazine Cover';
  return `Extra #${index + 1}`;
};

const SectionIcon = ({ id }) => {
  const props = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (id) {
    case 'overview':
      return <svg {...props}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>;
    case 'socialMediaItems':
      return <svg {...props}><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>;
    case 'thumbnailItems':
      return <svg {...props}><rect x="2" y="5" width="20" height="14" rx="2" /><polygon points="10 9 15 12 10 15 10 9" /></svg>;
    case 'printMediaItems':
      return <svg {...props}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>;
    case 'posterItems':
      return <svg {...props}><rect x="4" y="2" width="16" height="20" rx="2" /><line x1="8" y1="7" x2="16" y2="7" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="8" y1="17" x2="12" y2="17" /></svg>;
    case 'aiDesignItems':
      return <svg {...props}><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" /></svg>;
    case 'contact':
      return <svg {...props}><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>;
    default:
      return null;
  }
};

const parseResponse = async (res) => {
  const rawText = await res.text();
  let json = null;
  if (rawText) {
    try {
      json = JSON.parse(rawText);
    } catch {
      json = null;
    }
  }
  const fallback = rawText && rawText.trim().length < 200
    ? rawText.trim()
    : (res.statusText || 'Unknown error');
  const errorMessage = json?.error || json?.message || fallback;
  return { ok: res.ok, status: res.status, data: json, errorMessage };
};

const AdminPanel = ({ onDataSaved, onExit }) => {
  const handleExit = () => {
    sessionStorage.removeItem('adminToken');
    localStorage.removeItem('adminToken');
    setAdminToken('');
    if (onExit) {
      onExit();
      return;
    }
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  const RAW_API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'https://client-portfolio-o7fz.onrender.com');
  const API_BASE = RAW_API_BASE.trim().replace(/\/+$/, '');

  const [data, setData] = useState(null);
  const [contactForm, setContactForm] = useState(DEFAULT_CONTACT);
  const [savedContact, setSavedContact] = useState(DEFAULT_CONTACT);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState(null);

  // Post Form State
  const [category, setCategory] = useState('socialMediaItems');
  const [title, setTitle] = useState('');
  const [image, setImage] = useState('');
  const [author, setAuthor] = useState('Aryan Sonkar');
  const [editIndex, setEditIndex] = useState(null);
  const [editOriginalCategory, setEditOriginalCategory] = useState(null);

  // Auth State (kept in memory only so login is required every time /admin is opened or reloaded)
  const [adminToken, setAdminToken] = useState('');
  const isAuthenticated = Boolean(adminToken);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const showNotice = useCallback((type, message) => {
    setNotice({ type, message });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    sessionStorage.removeItem('adminToken');
    localStorage.removeItem('adminToken');
  }, []);

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + adminToken
  });

  const handleAuthError = useCallback(() => {
    sessionStorage.removeItem('adminToken');
    localStorage.removeItem('adminToken');
    setAdminToken('');
    setLoginError('Session expired ya unauthorized. Kripya dobara login karein.');
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setDbError('');
    try {
      const [postsRes, contactRes] = await Promise.all([
        fetch(`${API_BASE}/api/get-posts`),
        fetch(`${API_BASE}/api/config/contact`)
      ]);

      const postsParsed = await parseResponse(postsRes);
      if (postsParsed.ok && postsParsed.data && !postsParsed.data.error) {
        setData(postsParsed.data);
      } else {
        setDbError(`Posts load nahi hue (HTTP ${postsParsed.status}): ${postsParsed.errorMessage}`);
      }

      const contactParsed = await parseResponse(contactRes);
      if (contactParsed.ok && contactParsed.data && !contactParsed.data.error) {
        const merged = { ...DEFAULT_CONTACT, ...contactParsed.data };
        setContactForm(merged);
        setSavedContact(merged);
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
      const target = API_BASE || window.location.origin;
      setDbError(`Server/CORS error: Backend (${target}) tak request nahi pahunchi. (${err.message})`);
    } finally {
      setLoading(false);
    }
  }, [API_BASE]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchQuery('');
    const targetSection = SECTIONS.find((s) => s.id === tabId);
    if (targetSection?.type === 'category' && editIndex === null) {
      setCategory(tabId);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput })
      });
      const parsed = await parseResponse(res);

      if (parsed.ok && parsed.data?.success && parsed.data?.token) {
        sessionStorage.removeItem('adminToken');
        localStorage.removeItem('adminToken');
        setAdminToken(parsed.data.token);
        setEmailInput('');
        setPasswordInput('');
        setLoginError('');
        showNotice('success', 'Logged in successfully.');
        return;
      }

      setLoginError(`Login failed (HTTP ${parsed.status}): ${parsed.errorMessage}`);
      if (parsed.status === 401) {
        setPasswordInput('');
      }
    } catch (err) {
      console.error('Login connection error:', err);
      const target = API_BASE || window.location.origin;
      setLoginError(`Server/CORS error: Backend (${target}) tak request nahi pahunchi. (${err.message})`);
    } finally {
      setLoggingIn(false);
    }
  };

  const persistPosts = async (updatedData, successMessage) => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/save-posts`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(updatedData)
      });
      if (res.status === 401) {
        handleAuthError();
        return false;
      }
      const parsed = await parseResponse(res);
      if (parsed.ok && parsed.data?.success) {
        setData(updatedData);
        if (onDataSaved) onDataSaved(updatedData);
        showNotice('success', successMessage);
        return true;
      }
      showNotice('error', `Save failed (HTTP ${parsed.status}): ${parsed.errorMessage}`);
      return false;
    } catch (err) {
      console.error('Save posts error:', err);
      showNotice('error', `Error saving posts: ${err.message}`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const resetPostForm = (nextCategory = activeTab) => {
    setEditIndex(null);
    setEditOriginalCategory(null);
    setTitle('');
    setImage('');
    setAuthor('Aryan Sonkar');
    const isCat = CATEGORIES.some((c) => c.id === nextCategory);
    if (isCat) setCategory(nextCategory);
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!data) {
      showNotice('error', 'Database data loaded nahi hai. Pehle Retry button click karein.');
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedImage = image.trim();
    const trimmedAuthor = author.trim() || 'Aryan Sonkar';

    if (!trimmedTitle || !trimmedImage) {
      showNotice('error', 'Post title aur image dono zaroori hain.');
      return;
    }

    if (trimmedImage.startsWith('blob:')) {
      showNotice('error', "Temporary 'blob:' link kaam nahi karega. Kripya file upload karein ya valid image URL paste karein.");
      return;
    }

    const updatedData = { ...data };
    const newItem = { title: trimmedTitle, image: trimmedImage, author: trimmedAuthor };

    if (editIndex !== null) {
      if (editOriginalCategory === category) {
        const updatedCat = [...(data[category] || [])];
        updatedCat[editIndex] = newItem;
        updatedData[category] = updatedCat;
      } else {
        const oldCat = [...(data[editOriginalCategory] || [])];
        oldCat.splice(editIndex, 1);
        updatedData[editOriginalCategory] = oldCat;
        updatedData[category] = [...(data[category] || []), newItem];
      }
    } else {
      updatedData[category] = [...(data[category] || []), newItem];
    }

    const ok = await persistPosts(
      updatedData,
      editIndex !== null ? 'Post updated successfully!' : 'Post added successfully!'
    );
    if (ok) {
      resetPostForm(category);
      if (activeTab !== 'overview' && activeTab !== category) {
        setActiveTab(category);
      }
    }
  };

  const ALLOWED_UPLOAD_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif'
  ]);

  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const compressImageToDataUrl = async (file) => {
    const originalDataUrl = await readFileAsDataUrl(file);
    if (file.type === 'image/gif' || file.size <= 350 * 1024) {
      return originalDataUrl;
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1600;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(originalDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const webpDataUrl = canvas.toDataURL('image/webp', 0.82);
        const compressed = webpDataUrl.startsWith('data:image/webp')
          ? webpDataUrl
          : canvas.toDataURL('image/jpeg', 0.82);

        resolve(compressed.length < originalDataUrl.length ? compressed : originalDataUrl);
      };
      img.onerror = () => resolve(originalDataUrl);
      img.src = originalDataUrl;
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      showNotice('error', 'Sirf PNG, JPG, WebP, GIF, ya AVIF images upload karein.');
      return;
    }

    setUploading(true);
    try {
      const base64Str = await compressImageToDataUrl(file);
      const approxBytes = Math.floor((base64Str.length - base64Str.indexOf(',') - 1) * 0.75);
      if (approxBytes > 5 * 1024 * 1024) {
        showNotice('error', 'Image compression ke baad bhi 5 MB se badi hai. Chhoti image upload karein.');
        return;
      }

      const res = await fetch(`${API_BASE}/api/upload-image`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name: file.name, imageBase64: base64Str })
      });
      if (res.status === 401) {
        handleAuthError();
        return;
      }
      const parsed = await parseResponse(res);
      if (parsed.ok && parsed.data?.success && parsed.data?.url) {
        setImage(parsed.data.url);
        showNotice('success', 'Image uploaded to database! Ab Add/Update button dabayein.');
      } else {
        showNotice('error', `Upload failed (HTTP ${parsed.status}): ${parsed.errorMessage}`);
      }
    } catch (err) {
      console.error('Upload error:', err);
      const target = API_BASE || window.location.origin;
      showNotice('error', `Upload error: Server (${target}) tak request nahi pahunchi. (${err.message})`);
    } finally {
      setUploading(false);
    }
  };

  const handleEditClick = (catId, index, item) => {
    setActiveTab(catId);
    setCategory(catId);
    setTitle(item.title || '');
    setImage(item.image || '');
    setAuthor(item.author || 'Aryan Sonkar');
    setEditIndex(index);
    setEditOriginalCategory(catId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (catId, index, itemTitle) => {
    if (!data) return;
    if (!window.confirm(`"${itemTitle}" ko delete karna hai?`)) return;
    const updatedCat = [...(data[catId] || [])];
    updatedCat.splice(index, 1);
    const updatedData = { ...data, [catId]: updatedCat };
    const ok = await persistPosts(updatedData, `"${itemTitle}" deleted.`);
    if (ok && editIndex === index && editOriginalCategory === catId) {
      resetPostForm(catId);
    }
  };

  const handleMoveItem = async (catId, index, direction) => {
    if (!data) return;
    const list = [...(data[catId] || [])];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);
    const updatedData = { ...data, [catId]: list };
    await persistPosts(updatedData, 'Order updated!');
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      const payload = {
        ...contactForm,
        whatsapp: String(contactForm.whatsapp || '').replace(/\D/g, '')
      };
      const res = await fetch(`${API_BASE}/api/save-contact`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.status === 401) {
        handleAuthError();
        return;
      }
      const parsed = await parseResponse(res);
      if (parsed.ok && parsed.data?.success && parsed.data?.contact) {
        setContactForm(parsed.data.contact);
        setSavedContact(parsed.data.contact);
        showNotice('success', 'Contact settings saved to database!');
      } else {
        showNotice('error', `Contact save failed (HTTP ${parsed.status}): ${parsed.errorMessage}`);
      }
    } catch (err) {
      console.error('Contact save error:', err);
      showNotice('error', `Error saving contact settings: ${err.message}`);
    } finally {
      setSavingContact(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('adminToken');
    localStorage.removeItem('adminToken');
    setAdminToken('');
    setLoginError('');
    setNotice(null);
  };

  const totalPosts = data
    ? CATEGORIES.reduce((sum, cat) => sum + (data[cat.id]?.length || 0), 0)
    : 0;

  if (loading) {
    return <div className="admin-loading">Loading Admin Panel...</div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="admin-login-wrapper">
        <div className="admin-login-card">
          <div className="login-header">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1dd1a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '10px' }}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <h2>Welcome <span style={{ color: '#1dd1a1' }}>back</span></h2>
            <p className="login-subtext">Log in to access your portfolio dashboard</p>
          </div>

          {loginError && (
            <div className="admin-inline-alert admin-inline-error" role="alert">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="login-form">
            <div className="login-input-group">
              <label htmlFor="admin-email">Email</label>
              <div className="login-input-wrapper">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a9bb2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <input
                  id="admin-email"
                  type="email"
                  placeholder="Enter your email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  autoComplete="email"
                  required
                  autoFocus
                  style={{ paddingRight: '1rem' }}
                />
              </div>
            </div>

            <div className="login-input-group">
              <label htmlFor="admin-password">Password</label>
              <div className="login-input-wrapper" style={{ display: 'flex', alignItems: 'center' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a9bb2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  autoComplete="current-password"
                  required
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ background: 'transparent', border: 'none', color: '#8a9bb2', cursor: 'pointer', padding: '0 5px' }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="login-submit-btn" disabled={loggingIn}>
              {loggingIn ? 'Signing in...' : 'Access Portfolio Dashboard'}
              {!loggingIn && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '8px' }}>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              )}
            </button>
          </form>

          <button type="button" className="login-return-btn" style={{ marginTop: '1rem' }} onClick={handleExit}>
            ← Back to Portfolio
          </button>
        </div>
      </div>
    );
  }

  const currentSection = SECTIONS.find((s) => s.id === activeTab) || SECTIONS[0];
  const isCategoryTab = currentSection.type === 'category';
  const rawItems = isCategoryTab && data ? (data[activeTab] || []) : [];
  const filteredItems = rawItems
    .map((item, originalIndex) => ({ item, originalIndex }))
    .filter(({ item }) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (item.title || '').toLowerCase().includes(q) || (item.author || '').toLowerCase().includes(q);
    });

  const cleanWhatsapp = String(contactForm.whatsapp || '').replace(/\D/g, '');
  const contactDirty = JSON.stringify(contactForm) !== JSON.stringify(savedContact);

  return (
    <div className="admin-shell">
      <aside className="admin-nav">
        <div className="admin-brand">
          <span className="admin-brand-dot" />
          <div>
            <h2>Arys Graphix</h2>
            <p>Admin Studio</p>
          </div>
        </div>

        <nav className="admin-nav-list" aria-label="Admin sections">
          {SECTIONS.map((sec) => {
            const count = sec.type === 'category' ? (data?.[sec.id]?.length ?? 0) : null;
            return (
              <button
                key={sec.id}
                type="button"
                className={`admin-nav-item ${activeTab === sec.id ? 'active' : ''}`}
                onClick={() => handleTabChange(sec.id)}
              >
                <span className="admin-nav-icon"><SectionIcon id={sec.id} /></span>
                <span className="admin-nav-label">{sec.label}</span>
                {count !== null && <span className="admin-nav-badge">{count}</span>}
              </button>
            );
          })}
        </nav>

        <div className="admin-nav-footer">
          <button type="button" className="admin-nav-action" onClick={handleExit}>
            View Live Site
          </button>
          <button type="button" className="admin-nav-action admin-nav-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>{currentSection.label}</h1>
            <p className="admin-topbar-sub">{currentSection.subtitle}</p>
          </div>
          <div className="admin-topbar-right">
            <span className={`admin-status-pill ${dbError ? 'status-err' : 'status-ok'}`}>
              {dbError ? 'DB Disconnected' : `${totalPosts} Total Items`}
            </span>
            <button type="button" className="admin-top-btn" onClick={handleExit}>
              Exit Admin
            </button>
            <button type="button" className="admin-top-btn admin-top-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {dbError && (
          <div className="admin-banner admin-banner-error" role="alert">
            <span>{dbError}</span>
            <button type="button" className="admin-banner-btn" onClick={loadAllData}>Retry</button>
          </div>
        )}

        {notice && (
          <div className={`admin-banner ${notice.type === 'success' ? 'admin-banner-success' : 'admin-banner-error'}`} role="status">
            <span>{notice.message}</span>
            <button type="button" className="admin-banner-close" onClick={() => setNotice(null)} aria-label="Dismiss notification">×</button>
          </div>
        )}

        {activeTab === 'overview' && (
          <section className="admin-overview">
            <div className="admin-overview-grid">
              {CATEGORIES.map((cat) => {
                const items = data?.[cat.id] || [];
                const preview = items[0]?.image;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className="admin-stat-card"
                    onClick={() => handleTabChange(cat.id)}
                  >
                    <div className="admin-stat-top">
                      <span className="admin-stat-icon"><SectionIcon id={cat.id} /></span>
                      <span className="admin-stat-count">{items.length}</span>
                    </div>
                    <h3>{cat.label}</h3>
                    <p>{items.length === 1 ? '1 item published' : `${items.length} items published`}</p>
                    {preview && (
                      <div className="admin-stat-thumb">
                        <img src={preview} alt={cat.label} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                      </div>
                    )}
                    <span className="admin-stat-link">Manage →</span>
                  </button>
                );
              })}

              <button
                type="button"
                className="admin-stat-card admin-stat-card-contact"
                onClick={() => handleTabChange('contact')}
              >
                <div className="admin-stat-top">
                  <span className="admin-stat-icon"><SectionIcon id="contact" /></span>
                  <span className="admin-stat-pill">Live</span>
                </div>
                <h3>Contact</h3>
                <p className="admin-stat-email">{savedContact.email}</p>
                <p className="admin-stat-meta">{savedContact.phone} · {savedContact.instagramHandle}</p>
                <span className="admin-stat-link">Edit Contact Details →</span>
              </button>
            </div>
          </section>
        )}

        {isCategoryTab && (
          <section className="admin-workspace">
            <div className="admin-form-card">
              <h2>{editIndex !== null ? 'Edit Post' : 'Add New Post'}</h2>
              <form className="admin-form" onSubmit={handleSavePost}>
                <div className="form-group">
                  <label htmlFor="post-category">Category</label>
                  <select id="post-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="post-title">Post Title</label>
                  <input
                    id="post-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="e.g. Puma Shoes Ad"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="post-image">Image (Upload or Paste URL)</label>
                  <div className="upload-row">
                    <input
                      id="post-image"
                      type="text"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      required
                      placeholder="https://... or /images/..."
                    />
                    <label className={`btn-upload ${uploading ? 'is-uploading' : ''}`}>
                      {uploading ? 'Uploading...' : 'Upload'}
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={handleFileUpload} disabled={uploading} style={{ display: 'none' }} />
                    </label>
                  </div>
                  {image && (
                    <div className="image-preview-box">
                      <img
                        src={image}
                        alt="Preview"
                        onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/300x180?text=Invalid+Image+Link'; }}
                      />
                      <button type="button" className="preview-clear-btn" onClick={() => setImage('')}>Remove</button>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="post-author">Author</label>
                  <input
                    id="post-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn-submit" disabled={saving || uploading || !data}>
                  {saving ? 'Saving...' : (editIndex !== null ? 'Update Post' : 'Add Post')}
                </button>
                {editIndex !== null && (
                  <button type="button" className="btn-cancel" disabled={saving} onClick={() => resetPostForm(activeTab)}>
                    Cancel Edit
                  </button>
                )}
              </form>
            </div>

            <div className="admin-list-card">
              <div className="admin-list-header">
                <div>
                  <h2>{currentSection.label} ({rawItems.length})</h2>
                  {activeTab === 'printMediaItems' && (
                    <p className="admin-list-note">Use arrows to assign Brochure (#1), Book Covers (#2–#3), and Magazine Cover (#4).</p>
                  )}
                </div>
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search title or author..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="admin-item-grid">
                {filteredItems.map(({ item, originalIndex }) => {
                  const slotLabel = activeTab === 'printMediaItems'
                    ? getPrintMediaSlotLabel(originalIndex)
                    : `#${originalIndex + 1}`;
                  return (
                    <div
                      key={`${activeTab}-${originalIndex}`}
                      className={`admin-item-card ${editIndex === originalIndex && editOriginalCategory === activeTab ? 'is-editing' : ''}`}
                    >
                      <div className="admin-item-media">
                        <img
                          src={item.image}
                          alt={item.title}
                          loading="lazy"
                          onError={(e) => { e.currentTarget.src = 'https://via.placeholder.com/300x180?text=Missing+Image'; }}
                        />
                        <span className="admin-slot-badge">{slotLabel}</span>
                      </div>
                      <div className="admin-item-info">
                        <p className="admin-item-title" title={item.title}>{item.title}</p>
                        <p className="admin-item-author">{item.author || 'Aryan Sonkar'}</p>
                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className="btn-order"
                            title="Move earlier"
                            disabled={saving || originalIndex === 0}
                            onClick={() => handleMoveItem(activeTab, originalIndex, -1)}
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            className="btn-order"
                            title="Move later"
                            disabled={saving || originalIndex === rawItems.length - 1}
                            onClick={() => handleMoveItem(activeTab, originalIndex, 1)}
                          >
                            →
                          </button>
                          <button
                            type="button"
                            className="btn-edit"
                            disabled={saving}
                            onClick={() => handleEditClick(activeTab, originalIndex, item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-delete"
                            disabled={saving}
                            onClick={() => handleDelete(activeTab, originalIndex, item.title)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredItems.length === 0 && (
                  <p className="admin-empty">
                    {searchQuery.trim() ? 'No matching posts found.' : 'No posts in this category yet. Add one from the form.'}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'contact' && (
          <section className="admin-workspace admin-contact-workspace">
            <div className="admin-form-card">
              <h2>Contact Information</h2>
              <form className="admin-form" onSubmit={handleSaveContact}>
                <div className="form-group">
                  <label htmlFor="contact-email">Email Address</label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    required
                    placeholder="you@example.com"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-phone">Phone (Display Text)</label>
                  <input
                    id="contact-phone"
                    type="text"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                    required
                    placeholder="+91 90269 02613"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-whatsapp">WhatsApp Number (Country code + digits)</label>
                  <input
                    id="contact-whatsapp"
                    type="text"
                    value={contactForm.whatsapp}
                    onChange={(e) => setContactForm((p) => ({ ...p, whatsapp: e.target.value }))}
                    required
                    placeholder="919026902613"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-ig-url">Instagram Profile URL</label>
                  <input
                    id="contact-ig-url"
                    type="url"
                    value={contactForm.instagram}
                    onChange={(e) => setContactForm((p) => ({ ...p, instagram: e.target.value }))}
                    required
                    placeholder="https://www.instagram.com/..."
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-ig-handle">Instagram Handle (Display Text)</label>
                  <input
                    id="contact-ig-handle"
                    type="text"
                    value={contactForm.instagramHandle}
                    onChange={(e) => setContactForm((p) => ({ ...p, instagramHandle: e.target.value }))}
                    placeholder="@arys.graphix"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-li-url">LinkedIn Profile URL</label>
                  <input
                    id="contact-li-url"
                    type="url"
                    value={contactForm.linkedin}
                    onChange={(e) => setContactForm((p) => ({ ...p, linkedin: e.target.value }))}
                    required
                    placeholder="https://www.linkedin.com/in/..."
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="contact-li-name">LinkedIn Name (Display Text)</label>
                  <input
                    id="contact-li-name"
                    type="text"
                    value={contactForm.linkedinName}
                    onChange={(e) => setContactForm((p) => ({ ...p, linkedinName: e.target.value }))}
                    placeholder="Aryan Sonkar"
                  />
                </div>

                <button type="submit" className="btn-submit" disabled={savingContact}>
                  {savingContact ? 'Saving...' : 'Save Contact Settings'}
                </button>
                {contactDirty && (
                  <button
                    type="button"
                    className="btn-cancel"
                    disabled={savingContact}
                    onClick={() => setContactForm(savedContact)}
                  >
                    Reset Changes
                  </button>
                )}
              </form>
            </div>

            <div className="admin-list-card">
              <h2>Live Contact Card Preview</h2>
              <p className="admin-list-note">Changes save directly to PostgreSQL and update your live Contact section.</p>
              <div className="contact-preview-stack">
                <a className="contact-preview-card preview-wa" href={`https://wa.me/${cleanWhatsapp}`} target="_blank" rel="noopener noreferrer">
                  <span className="preview-label">WhatsApp</span>
                  <span className="preview-val">{contactForm.phone || '—'}</span>
                </a>
                <a className="contact-preview-card preview-mail" href={`mailto:${contactForm.email}`}>
                  <span className="preview-label">Email</span>
                  <span className="preview-val">{contactForm.email || '—'}</span>
                </a>
                <a className="contact-preview-card preview-ig" href={contactForm.instagram} target="_blank" rel="noopener noreferrer">
                  <span className="preview-label">Instagram</span>
                  <span className="preview-val">{contactForm.instagramHandle || '@arys.graphix'}</span>
                </a>
                <a className="contact-preview-card preview-li" href={contactForm.linkedin} target="_blank" rel="noopener noreferrer">
                  <span className="preview-label">LinkedIn</span>
                  <span className="preview-val">{contactForm.linkedinName || 'Aryan Sonkar'}</span>
                </a>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default AdminPanel;
