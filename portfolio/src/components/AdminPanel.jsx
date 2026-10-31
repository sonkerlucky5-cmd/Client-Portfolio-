import React, { useState, useEffect } from 'react';
import './AdminPanel.css';

const AdminPanel = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [category, setCategory] = useState('socialMediaItems');
  const [title, setTitle] = useState('');
  const [image, setImage] = useState('');
  const [author, setAuthor] = useState('Aryan Sonkar');

  const [editIndex, setEditIndex] = useState(null);
  const [editOriginalCategory, setEditOriginalCategory] = useState(null);

  const categories = [
    { id: 'socialMediaItems', label: 'Social Media Post' },
    { id: 'thumbnailItems', label: 'Thumbnails' },
    { id: 'posterItems', label: 'Posters' },
    { id: 'printMediaItems', label: 'Print Media' },
    { id: 'aiDesignItems', label: 'AI Designs' },
  ];

  const [isAuthenticated, setIsAuthenticated] = useState(!!sessionStorage.getItem('adminToken'));
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const API_BASE = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'https://client-portfolio-o7fz.onrender.com');

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + sessionStorage.getItem('adminToken')
  });

  const handleAuthError = () => {
    sessionStorage.removeItem('adminToken');
    setIsAuthenticated(false);
    alert('Session expired ya unauthorized. Kripya dobara login karein.');
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/get-posts`)
      .then(res => res.json())
      .then(fetchedData => {
        if (!fetchedData.error) {
          setData(fetchedData);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load JSON data:", err);
        setLoading(false);
      });
  }, [API_BASE]);

  const handleLogin = (e) => {
    e.preventDefault();
    fetch(`${API_BASE}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: passwordInput })
    })
      .then(res => res.json())
      .then(result => {
        if (result.success && result.token) {
          sessionStorage.setItem('adminToken', result.token);
          setIsAuthenticated(true);
        } else {
          alert(result.error || 'Galat Password! (Wrong Password)');
          setPasswordInput('');
        }
      })
      .catch((err) => {
        console.error('Login connection error:', err);
        alert('Server se connect nahi hua. Please check your backend connection.');
      });
  };

  const handleAddPost = (e) => {
    e.preventDefault();
    if (!data) return;
    
    if (image.startsWith('blob:')) {
      alert("Bhai, 'blob:' wale link Whatsapp web ke temporary memory links hote hain jo dusri jagah kaam nahi karte. Kripya direct image file upload karein ya koi valid image link daalein.");
      return;
    }

    let updatedData = { ...data };

    if (editIndex !== null) {
      if (editOriginalCategory === category) {
        const updatedCategoryData = [...(data[category] || [])];
        updatedCategoryData[editIndex] = { image, title, author };
        updatedData[category] = updatedCategoryData;
      } else {
        const oldCategoryData = [...(data[editOriginalCategory] || [])];
        oldCategoryData.splice(editIndex, 1);
        updatedData[editOriginalCategory] = oldCategoryData;
        
        const newCategoryData = [...(data[category] || []), { image, title, author }];
        updatedData[category] = newCategoryData;
      }
    } else {
      const newCategoryData = [...(data[category] || []), { image, title, author }];
      updatedData[category] = newCategoryData;
    }

    setSaving(true);
    fetch(`${API_BASE}/api/save-posts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(updatedData)
    })
    .then(async (res) => {
      if (res.status === 401) {
        handleAuthError();
        return null;
      }
      return res.json();
    })
    .then(res => {
      setSaving(false);
      if (!res) return;
      if (res.success) {
        setData(updatedData);
        setTitle('');
        setImage('');
        setEditIndex(null);
        setEditOriginalCategory(null);
        alert(editIndex !== null ? 'Post updated successfully!' : 'Post added successfully!');
      } else {
        alert('Failed to save post: ' + (res.error || 'Unknown error'));
      }
    })
    .catch(err => {
      setSaving(false);
      console.error(err);
      alert('Error updating posts.');
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Read local file as base64
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64Str = uploadEvent.target.result;
      // Send to server to upload to Cloudinary
      fetch(`${API_BASE}/api/upload-image`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ name: file.name, imageBase64: base64Str })
      })
      .then(async (res) => {
        if (res.status === 401) {
          handleAuthError();
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (!data) return;
        if (data.success) {
          setImage(data.url);
        } else {
          alert("Upload failed: " + (data.error || 'Upload error'));
        }
      })
      .catch(err => {
        console.error(err);
        alert("Upload failed! Could not reach server.");
      });
    };
    reader.readAsDataURL(file);
  };

  const handleEditClick = (catId, index, item) => {
    setCategory(catId);
    setTitle(item.title);
    setImage(item.image);
    setAuthor(item.author || 'Aryan Sonkar');
    setEditIndex(index);
    setEditOriginalCategory(catId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditIndex(null);
    setEditOriginalCategory(null);
    setTitle('');
    setImage('');
    setCategory('socialMediaItems');
  };

  const handleDelete = (catId, index) => {
    if (!window.confirm('Delete this post?')) return;
    const updatedCategoryData = [...data[catId]];
    updatedCategoryData.splice(index, 1);
    
    const updatedData = { ...data, [catId]: updatedCategoryData };
    setSaving(true);
    
    fetch(`${API_BASE}/api/save-posts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(updatedData)
    })
    .then(async (res) => {
      if (res.status === 401) {
        handleAuthError();
        return null;
      }
      return res.json();
    })
    .then(res => {
      setSaving(false);
      if (res && res.success) {
        setData(updatedData);
      }
    })
    .catch(err => {
      setSaving(false);
      console.error(err);
    });
  };

  if (loading) return <div className="admin-loading">Loading Admin Panel...</div>;

  if (!isAuthenticated) return (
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

        <form onSubmit={handleLogin} className="login-form">
          <div className="login-input-group">
            <label>Password</label>
            <div className="login-input-wrapper" style={{ display: 'flex', alignItems: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a9bb2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Enter your password" 
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required 
                autoFocus
                style={{ flex: 1 }}
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)} 
                style={{ background: 'transparent', border: 'none', color: '#8a9bb2', cursor: 'pointer', padding: '0 5px' }}
                title={showPassword ? "Hide password" : "Show password"}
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
          
          <div className="login-forgot-password">
            <span>Forgot password?</span>
          </div>

          <button type="submit" className="login-submit-btn">
            Access Portfolio Dashboard
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: '8px' }}>
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="admin-panel-container">
      <div className="admin-header">
        <h1>Admin Control Panel</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => {
              sessionStorage.removeItem('adminToken');
              setIsAuthenticated(false);
            }} 
            className="btn-exit"
            style={{ background: '#e74c3c' }}
          >
            Logout
          </button>
          <button onClick={() => window.location.hash = ''} className="btn-exit">Exit Admin</button>
        </div>
      </div>
      
      <div className="admin-content">
        <div className="admin-sidebar">
          <h2>{editIndex !== null ? 'Edit Post' : 'Add New Post'}</h2>
          <form className="admin-form" onSubmit={handleAddPost}>
            <div className="form-group">
              <label>Select Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Post Title</label>
              <input 
                type="text" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required 
                placeholder="e.g. Puma Shoes Ad"
              />
            </div>
            <div className="form-group">
              <label>Image (Upload from PC or Paste Link)</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input 
                  type="text" 
                  value={image} 
                  onChange={(e) => setImage(e.target.value)} 
                  required 
                  placeholder="https://example.com/image.jpg"
                  style={{ flex: 1 }}
                />
                <label className="btn-upload" style={{ background: '#48dbfb', color: '#000', padding: '0.8rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Upload
                  <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
                </label>
              </div>
              {image && (
                <div style={{ marginTop: '10px', textAlign: 'center' }}>
                  <p style={{ fontSize: '0.8rem', color: '#8a9bb2', marginBottom: '5px' }}>Live Preview:</p>
                  <img 
                    src={image} 
                    alt="Preview" 
                    style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '8px', border: '1px solid #333' }}
                    onError={(e) => { e.target.src='https://via.placeholder.com/150?text=Invalid+Link'; }}
                  />
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Author</label>
              <input 
                type="text" 
                value={author} 
                onChange={(e) => setAuthor(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn-submit" disabled={saving}>
              {saving ? 'Saving...' : (editIndex !== null ? 'Update Post' : 'Add Post')}
            </button>
            {editIndex !== null && (
              <button type="button" onClick={cancelEdit} className="btn-cancel" disabled={saving} style={{ marginTop: '10px', width: '100%', background: '#444', color: 'white', padding: '1rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                Cancel Edit
              </button>
            )}
          </form>
        </div>

        <div className="admin-preview">
          <h2>Manage Existing Posts</h2>
          {data && categories.map(cat => (
            <div key={cat.id} className="admin-category-block">
              <h3>{cat.label} ({data[cat.id]?.length || 0})</h3>
              <div className="admin-item-grid">
                {data[cat.id]?.map((item, index) => (
                  <div key={index} className="admin-item-card">
                    <img src={item.image} alt={item.title} onError={(e) => { e.target.src='https://via.placeholder.com/150'; }} />
                    <div className="admin-item-info">
                      <p className="admin-item-title">{item.title}</p>
                      <div className="admin-item-actions" style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={() => handleEditClick(cat.id, index, item)} className="btn-edit" style={{ flex: 1, background: 'transparent', color: '#feca57', border: '1px solid #feca57', padding: '0.5rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>Edit</button>
                        <button onClick={() => handleDelete(cat.id, index)} className="btn-delete" style={{ flex: 1 }}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
                {(!data[cat.id] || data[cat.id].length === 0) && <p className="admin-empty">No posts yet.</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
