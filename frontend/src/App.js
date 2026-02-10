import React, { useState, useEffect, createContext, useContext, useCallback } from "react";
import "@/index.css";
import { BrowserRouter, Routes, Route, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { Toaster, toast } from "sonner";
import { 
  Pencil, X, Check, Plus, Trash2, Upload, ExternalLink, 
  Calendar, MapPin, Clock, Mail, Users, Heart, Target, 
  Eye, Lightbulb, ChevronRight, Lock, LogOut, Settings,
  Menu, ArrowRight, UserPlus, Download, ClipboardList
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext(null);

const useAuth = () => useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("adminToken"));
  const [isEditMode, setIsEditMode] = useState(false);

  const login = async (password) => {
    try {
      const res = await axios.post(`${API}/auth/login`, { password });
      if (res.data.success) {
        localStorage.setItem("adminToken", res.data.token);
        setToken(res.data.token);
        return true;
      }
    } catch (e) {
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem("adminToken");
    setToken(null);
    setIsEditMode(false);
  };

  return (
    <AuthContext.Provider value={{ token, login, logout, isEditMode, setIsEditMode }}>
      {children}
    </AuthContext.Provider>
  );
};

// Editable Text Component
const EditableText = ({ value, onChange, multiline = false, className = "", placeholder = "" }) => {
  const { isEditMode, token } = useAuth();
  const [editing, setEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);

  useEffect(() => {
    setTempValue(value);
  }, [value]);

  if (!isEditMode || !token) {
    return <span className={className} dangerouslySetInnerHTML={{ __html: value.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />;
  }

  if (editing) {
    return multiline ? (
      <div className="relative">
        <textarea
          data-testid="editable-textarea"
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          className={`${className} min-h-[100px] p-2 border rounded`}
          autoFocus
        />
        <div className="flex gap-2 mt-2">
          <button 
            data-testid="save-edit-btn"
            onClick={() => { onChange(tempValue); setEditing(false); toast.success("Saved!"); }}
            className="btn-primary text-sm py-1 px-3 flex items-center gap-1"
          >
            <Check size={14} /> Save
          </button>
          <button 
            data-testid="cancel-edit-btn"
            onClick={() => { setTempValue(value); setEditing(false); }}
            className="btn-secondary text-sm py-1 px-3 flex items-center gap-1"
          >
            <X size={14} /> Cancel
          </button>
        </div>
      </div>
    ) : (
      <div className="inline-flex items-center gap-2">
        <input
          data-testid="editable-input"
          type="text"
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          className={`${className} px-2 py-1 border rounded`}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter") { onChange(tempValue); setEditing(false); toast.success("Saved!"); }
            if (e.key === "Escape") { setTempValue(value); setEditing(false); }
          }}
        />
        <button onClick={() => { onChange(tempValue); setEditing(false); toast.success("Saved!"); }} className="text-green-600 hover:text-green-700">
          <Check size={16} />
        </button>
        <button onClick={() => { setTempValue(value); setEditing(false); }} className="text-red-500 hover:text-red-600">
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <span 
      className={`editable-wrapper ${className} cursor-pointer`}
      onClick={() => setEditing(true)}
      data-testid="editable-text"
    >
      <span dangerouslySetInnerHTML={{ __html: value.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
      <button className="edit-button" title="Edit">
        <Pencil size={12} />
      </button>
    </span>
  );
};

// Editable Image Component
const EditableImage = ({ src, onChange, className = "", alt = "" }) => {
  const { isEditMode, token } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [imageUrl, setImageUrl] = useState(src);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setImageUrl(src);
  }, [src]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    
    try {
      const res = await axios.post(`${API}/upload?token=${token}`, formData);
      const newUrl = `${BACKEND_URL}${res.data.url}`;
      setImageUrl(newUrl);
      onChange(newUrl);
      setShowModal(false);
      toast.success("Image uploaded!");
    } catch (e) {
      toast.error("Upload failed");
    }
    setUploading(false);
  };

  const handleUrlSave = () => {
    onChange(imageUrl);
    setShowModal(false);
    toast.success("Image updated!");
  };

  if (!isEditMode || !token) {
    return src ? <img src={src} alt={alt} className={className} /> : <div className={`${className} bg-gray-200 flex items-center justify-center`}><Users size={48} className="text-gray-400" /></div>;
  }

  return (
    <>
      <div className="editable-wrapper relative" onClick={() => setShowModal(true)} data-testid="editable-image">
        {src ? (
          <img src={src} alt={alt} className={className} />
        ) : (
          <div className={`${className} bg-gray-200 flex items-center justify-center cursor-pointer`}>
            <Upload size={48} className="text-gray-400" />
          </div>
        )}
        <button className="edit-button" title="Change Image">
          <Pencil size={12} />
        </button>
      </div>
      
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-heading font-semibold mb-4">Update Image</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Upload New Image</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleUpload}
                  className="w-full"
                  disabled={uploading}
                  data-testid="image-upload-input"
                />
                {uploading && <p className="text-sm text-gray-500 mt-1">Uploading...</p>}
              </div>
              
              <div className="text-center text-gray-400">or</div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Image URL</label>
                <input 
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  data-testid="image-url-input"
                />
              </div>
              
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowModal(false)} className="btn-secondary py-2 px-4">Cancel</button>
                <button onClick={handleUrlSave} className="btn-primary py-2 px-4" data-testid="save-image-url-btn">Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// Header Component
const Header = () => {
  const { token, logout, isEditMode, setIsEditMode } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { href: "#about", label: "About" },
    { href: "#mission", label: "Mission" },
    { href: "#resources", label: "Resources" },
    { href: "#team", label: "Team" },
    { href: "#summit", label: "Summit" },
    { href: "#contact", label: "Contact" },
  ];

  return (
    <header className="glass-header fixed top-0 left-0 right-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <a href="#" className="font-heading font-semibold text-xl text-[--foreground]" data-testid="header-logo">
          CCC
        </a>
        
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <a 
              key={link.href}
              href={link.href} 
              className="text-[--foreground-muted] hover:text-[--foreground] transition-colors text-sm font-medium"
              data-testid={`nav-${link.label.toLowerCase()}`}
            >
              {link.label}
            </a>
          ))}
        </nav>
        
        <div className="flex items-center gap-3">
          {token ? (
            <>
              <button 
                onClick={() => setIsEditMode(!isEditMode)}
                className={`btn-ghost text-sm flex items-center gap-2 ${isEditMode ? 'bg-[--primary] text-white' : ''}`}
                data-testid="toggle-edit-mode-btn"
              >
                <Pencil size={16} />
                {isEditMode ? "Editing" : "Edit"}
              </button>
              <button 
                onClick={() => navigate("/admin")}
                className="btn-ghost text-sm flex items-center gap-2"
                data-testid="admin-dashboard-btn"
              >
                <Settings size={16} />
              </button>
              <button 
                onClick={logout}
                className="btn-ghost text-sm flex items-center gap-2 text-red-500"
                data-testid="logout-btn"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <button 
              onClick={() => navigate("/login")}
              className="btn-ghost text-sm flex items-center gap-2"
              data-testid="login-btn"
            >
              <Lock size={16} />
              Admin
            </button>
          )}
          
          <button 
            className="md:hidden btn-ghost"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-btn"
          >
            <Menu size={24} />
          </button>
        </div>
      </div>
      
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-[--border] py-4">
          {navLinks.map((link) => (
            <a 
              key={link.href}
              href={link.href} 
              className="block px-6 py-2 text-[--foreground-muted] hover:text-[--foreground] hover:bg-[--background-alt]"
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
};

// Hero Section
const HeroSection = ({ content, onUpdate }) => {
  const { token } = useAuth();
  
  const updateField = (field, value) => {
    if (token) {
      onUpdate({ ...content, [field]: value });
    }
  };

  return (
    <section className="min-h-screen pt-24 pb-16 px-6 flex items-center" style={{ background: 'linear-gradient(135deg, #FDFCF8 0%, #F4F1EA 100%)' }} data-testid="hero-section">
      <div className="max-w-7xl mx-auto w-full">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 animate-fadeInUp">
            <div className="flex items-center gap-4">
              <EditableImage 
                src={content.badge_image}
                onChange={(v) => updateField("badge_image", v)}
                className="w-16 h-16 rounded-full object-cover"
                alt="Summit Badge"
              />
              <EditableText 
                value={content.badge_text}
                onChange={(v) => updateField("badge_text", v)}
                className="text-[--foreground-muted] font-medium"
              />
            </div>
            
            <h1 className="font-heading text-5xl md:text-7xl font-semibold tracking-tight text-[--foreground]">
              <EditableText 
                value={content.main_title}
                onChange={(v) => updateField("main_title", v)}
              />
            </h1>
            
            <p className="text-xl md:text-2xl text-[--foreground-muted]">
              <EditableText 
                value={content.subtitle}
                onChange={(v) => updateField("subtitle", v)}
              />
            </p>
            
            <p className="text-lg text-[--foreground]">
              <EditableText 
                value={content.description}
                onChange={(v) => updateField("description", v)}
              />
            </p>
            
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-[--border]">
                <Calendar size={16} className="text-[--primary]" />
                <EditableText value={content.event_date} onChange={(v) => updateField("event_date", v)} />
              </span>
              <span className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-[--border]">
                <MapPin size={16} className="text-[--primary]" />
                <EditableText value={content.event_location} onChange={(v) => updateField("event_location", v)} />
              </span>
              <span className="flex items-center gap-2 bg-[--primary] text-white px-4 py-2 rounded-full">
                <EditableText value={content.event_badge} onChange={(v) => updateField("event_badge", v)} className="text-white" />
              </span>
            </div>
            
            <div className="flex flex-wrap gap-4 pt-4">
              <a href="#summit" className="btn-primary flex items-center gap-2" data-testid="hero-cta-primary">
                <EditableText value={content.cta_primary_text} onChange={(v) => updateField("cta_primary_text", v)} />
                <ArrowRight size={18} />
              </a>
              <a href="#about" className="btn-secondary flex items-center gap-2" data-testid="hero-cta-secondary">
                <EditableText value={content.cta_secondary_text} onChange={(v) => updateField("cta_secondary_text", v)} />
              </a>
            </div>
          </div>
          
          <div className="relative animate-fadeInUp animate-delay-200">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img 
                src="https://images.unsplash.com/photo-1619951007086-ab6ef9affbf1?w=800"
                alt="Philadelphia skyline"
                className="w-full h-[500px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[--foreground]/60 to-transparent" />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-6 shadow-xl border border-[--border]">
              <div className="text-4xl font-heading font-bold text-[--primary]">15%</div>
              <div className="text-sm text-[--foreground-muted]">Food Insecure in Philly</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// About Section
const AboutSection = ({ content, onUpdate }) => {
  const { token } = useAuth();
  
  const updateField = (field, value) => {
    if (token) onUpdate({ ...content, [field]: value });
  };

  const updateFeature = (index, value) => {
    const features = [...content.features];
    features[index] = value;
    onUpdate({ ...content, features });
  };

  const updateFocusItem = (index, value) => {
    const focus_items = [...content.focus_items];
    focus_items[index] = value;
    onUpdate({ ...content, focus_items });
  };

  return (
    <section id="about" className="py-24 px-6 bg-white" data-testid="about-section">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16">
          <div className="space-y-6">
            <span className="section-badge">
              <EditableText value={content.section_badge} onChange={(v) => updateField("section_badge", v)} />
            </span>
            
            <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight">
              <EditableText value={content.title} onChange={(v) => updateField("title", v)} />
            </h2>
            
            <p className="text-xl text-[--foreground-muted]">
              <EditableText value={content.subtitle} onChange={(v) => updateField("subtitle", v)} />
            </p>
            
            <div className="text-[--foreground] space-y-4 leading-relaxed">
              <EditableText value={content.description} onChange={(v) => updateField("description", v)} multiline />
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-4">
              {content.features.map((feature, i) => (
                <div key={i} className="flex items-center gap-3 bg-[--background-alt] rounded-lg p-4">
                  <div className="w-2 h-2 rounded-full bg-[--primary]" />
                  <EditableText value={feature} onChange={(v) => updateFeature(i, v)} className="font-medium" />
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-[--background] rounded-2xl p-8 border border-[--border]">
            <h3 className="font-heading text-2xl font-semibold mb-6">
              <EditableText value={content.focus_title} onChange={(v) => updateField("focus_title", v)} />
            </h3>
            <ul className="space-y-4">
              {content.focus_items.map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <ChevronRight size={20} className="text-[--primary] flex-shrink-0 mt-1" />
                  <EditableText value={item} onChange={(v) => updateFocusItem(i, v)} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

// Mission Section
const MissionSection = ({ content, onUpdate }) => {
  const { token } = useAuth();
  
  const updateField = (field, value) => {
    if (token) onUpdate({ ...content, [field]: value });
  };

  const cards = [
    { icon: Heart, titleField: "motto_title", textField: "motto_text", descField: "motto_description", color: "primary" },
    { icon: Target, titleField: "mission_title", textField: "mission_text", color: "secondary" },
    { icon: Eye, titleField: "vision_title", textField: "vision_text", color: "accent" },
  ];

  return (
    <section id="mission" className="py-24 px-6 bg-[--background]" data-testid="mission-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="section-badge">
            <EditableText value={content.section_badge} onChange={(v) => updateField("section_badge", v)} />
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight mt-4">
            <EditableText value={content.title} onChange={(v) => updateField("title", v)} />
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8">
          {cards.map((card, i) => (
            <div key={i} className="card-marketing p-8 text-center">
              <div className={`w-16 h-16 rounded-full mx-auto mb-6 flex items-center justify-center ${
                card.color === "primary" ? "bg-[--primary]/10" : 
                card.color === "secondary" ? "bg-[--secondary]/10" : "bg-[--accent]/10"
              }`}>
                <card.icon size={28} className={
                  card.color === "primary" ? "text-[--primary]" : 
                  card.color === "secondary" ? "text-[--secondary]" : "text-[--accent]"
                } />
              </div>
              <h3 className="font-heading text-lg font-semibold mb-2">
                <EditableText value={content[card.titleField]} onChange={(v) => updateField(card.titleField, v)} />
              </h3>
              <p className={`text-2xl font-heading font-semibold mb-4 ${
                card.color === "primary" ? "text-[--primary]" : 
                card.color === "secondary" ? "text-[--secondary]" : "text-[--accent]"
              }`}>
                <EditableText value={content[card.textField]} onChange={(v) => updateField(card.textField, v)} />
              </p>
              {card.descField && (
                <p className="text-[--foreground-muted]">
                  <EditableText value={content[card.descField]} onChange={(v) => updateField(card.descField, v)} />
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// Resources Section
const ResourcesSection = ({ content, onUpdate, onAddItem, onDeleteItem }) => {
  const { token, isEditMode } = useAuth();
  
  const updateField = (field, value) => {
    if (token) onUpdate({ ...content, [field]: value });
  };

  return (
    <section id="resources" className="py-24 px-6 bg-white" data-testid="resources-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="section-badge">
            <EditableText value={content.section_badge} onChange={(v) => updateField("section_badge", v)} />
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight mt-4">
            <EditableText value={content.title} onChange={(v) => updateField("title", v)} />
          </h2>
          <p className="text-xl text-[--foreground-muted] mt-4 max-w-2xl mx-auto">
            <EditableText value={content.subtitle} onChange={(v) => updateField("subtitle", v)} />
          </p>
        </div>
        
        <div className="bento-grid">
          {content.items?.map((item, i) => (
            <div key={item.id} className="card-marketing p-6 relative">
              {isEditMode && token && (
                <button 
                  onClick={() => onDeleteItem(item.id)}
                  className="absolute top-4 right-4 text-red-500 hover:text-red-600 bg-white rounded-full p-1 shadow"
                  data-testid={`delete-resource-${i}`}
                >
                  <Trash2 size={16} />
                </button>
              )}
              <div className="text-sm text-[--foreground-muted] mb-2">Partner: {item.partner}</div>
              <h3 className="font-heading text-xl font-semibold mb-3">{item.title}</h3>
              <p className="text-[--foreground-muted] mb-4">{item.description}</p>
              <div className="flex flex-wrap gap-2">
                <a href={item.view_link} target="_blank" rel="noopener noreferrer" className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
                  View List <ExternalLink size={14} />
                </a>
                {item.add_link && (
                  <a href={item.add_link} target="_blank" rel="noopener noreferrer" className="btn-secondary text-sm py-2 px-4 flex items-center gap-1">
                    Add Your Info <Plus size={14} />
                  </a>
                )}
              </div>
              {item.examples && item.examples.length > 0 && (
                <div className="mt-4 pt-4 border-t border-[--border]">
                  <div className="text-sm text-[--foreground-muted] mb-2">See Examples:</div>
                  <div className="flex flex-wrap gap-2">
                    {item.examples.map((ex, j) => (
                      <a key={j} href={ex.url} target="_blank" rel="noopener noreferrer" className="text-[--primary] text-sm hover:underline">
                        {ex.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        
        {isEditMode && token && (
          <div className="mt-8 text-center">
            <button onClick={onAddItem} className="btn-secondary flex items-center gap-2 mx-auto" data-testid="add-resource-btn">
              <Plus size={18} /> Add Resource
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

// Team Section
const TeamSection = ({ content, onUpdate, onAddMember, onDeleteMember }) => {
  const { token, isEditMode } = useAuth();
  
  const updateField = (field, value) => {
    if (token) onUpdate({ ...content, [field]: value });
  };

  const updateMember = (memberId, field, value) => {
    const members = content.members.map(m => 
      m.id === memberId ? { ...m, [field]: value } : m
    );
    onUpdate({ ...content, members });
  };

  return (
    <section id="team" className="py-24 px-6 bg-[--background]" data-testid="team-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="section-badge">
            <EditableText value={content.section_badge} onChange={(v) => updateField("section_badge", v)} />
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight mt-4">
            <EditableText value={content.title} onChange={(v) => updateField("title", v)} />
          </h2>
          <p className="text-xl text-[--foreground-muted] mt-4 max-w-2xl mx-auto">
            <EditableText value={content.subtitle} onChange={(v) => updateField("subtitle", v)} />
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {content.members?.map((member) => (
            <div key={member.id} className="team-card relative">
              {isEditMode && token && (
                <button 
                  onClick={() => onDeleteMember(member.id)}
                  className="absolute top-4 right-4 z-10 text-red-500 hover:text-red-600 bg-white rounded-full p-2 shadow"
                  data-testid={`delete-member-${member.id}`}
                >
                  <Trash2 size={16} />
                </button>
              )}
              <EditableImage 
                src={member.image_url}
                onChange={(v) => updateMember(member.id, "image_url", v)}
                className="w-full h-64 object-cover"
                alt={member.name}
              />
              <div className="p-6">
                <h3 className="font-heading text-xl font-semibold">
                  <EditableText value={member.name} onChange={(v) => updateMember(member.id, "name", v)} />
                </h3>
                <p className="text-[--primary] font-medium">
                  <EditableText value={member.role} onChange={(v) => updateMember(member.id, "role", v)} />
                </p>
                <p className="text-[--foreground-muted] text-sm mb-3">
                  <EditableText value={member.organization} onChange={(v) => updateMember(member.id, "organization", v)} />
                </p>
                <p className="text-[--foreground-muted] text-sm">
                  <EditableText value={member.description} onChange={(v) => updateMember(member.id, "description", v)} multiline />
                </p>
              </div>
            </div>
          ))}
        </div>
        
        {isEditMode && token && (
          <div className="mt-8 text-center">
            <button onClick={onAddMember} className="btn-secondary flex items-center gap-2 mx-auto" data-testid="add-team-member-btn">
              <Plus size={18} /> Add Team Member
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

// Registration Modal
const RegistrationModal = ({ isOpen, onClose, eventContent }) => {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    organization: "",
    role: "",
    dietary_restrictions: "",
    sessions_interested: [],
    comments: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const sessions = [
    "Round Table (9:00 - 11:00 AM)",
    "Resource Fair & Networking Lunch (11:00 AM - 1:00 PM)",
    "Welcome, Skit & Topic Leader Panels (1:00 - 2:45 PM)",
    "'How To' Workshops (3:00 - 5:00 PM)"
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await axios.post(`${API}/registrations`, formData);
      setSuccess(true);
      toast.success("Registration successful! We look forward to seeing you.");
    } catch (error) {
      if (error.response?.status === 400) {
        toast.error(error.response.data.detail || "This email is already registered");
      } else {
        toast.error("Registration failed. Please try again.");
      }
    }
    setSubmitting(false);
  };

  const toggleSession = (session) => {
    setFormData(prev => ({
      ...prev,
      sessions_interested: prev.sessions_interested.includes(session)
        ? prev.sessions_interested.filter(s => s !== session)
        : [...prev.sessions_interested, session]
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content max-w-lg" onClick={e => e.stopPropagation()} data-testid="registration-modal">
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-heading text-2xl font-semibold">Register for Food Summit '26</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        {success ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <Check size={32} className="text-green-600" />
            </div>
            <h3 className="font-heading text-xl font-semibold mb-2">You're Registered!</h3>
            <p className="text-[--foreground-muted] mb-6">
              Thank you for registering for the Philly Food Summit 2026. We'll see you on March 25th!
            </p>
            <button onClick={onClose} className="btn-primary">Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={formData.first_name}
                  onChange={e => setFormData({...formData, first_name: e.target.value})}
                  data-testid="reg-first-name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={formData.last_name}
                  onChange={e => setFormData({...formData, last_name: e.target.value})}
                  data-testid="reg-last-name"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
                data-testid="reg-email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Organization</label>
              <input
                type="text"
                value={formData.organization}
                onChange={e => setFormData({...formData, organization: e.target.value})}
                placeholder="Your organization or community group"
                data-testid="reg-organization"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Role/Title</label>
              <input
                type="text"
                value={formData.role}
                onChange={e => setFormData({...formData, role: e.target.value})}
                placeholder="Your role or title"
                data-testid="reg-role"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Dietary Restrictions</label>
              <input
                type="text"
                value={formData.dietary_restrictions}
                onChange={e => setFormData({...formData, dietary_restrictions: e.target.value})}
                placeholder="Vegetarian, vegan, allergies, etc."
                data-testid="reg-dietary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Sessions You Plan to Attend</label>
              <div className="space-y-2">
                {sessions.map((session, i) => (
                  <label key={i} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.sessions_interested.includes(session)}
                      onChange={() => toggleSession(session)}
                      className="w-4 h-4 rounded border-[--border] text-[--primary]"
                    />
                    <span className="text-sm">{session}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Comments or Questions</label>
              <textarea
                value={formData.comments}
                onChange={e => setFormData({...formData, comments: e.target.value})}
                placeholder="Anything else you'd like us to know?"
                rows={3}
                data-testid="reg-comments"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
              <button 
                type="submit" 
                disabled={submitting}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
                data-testid="reg-submit-btn"
              >
                {submitting ? "Registering..." : <><UserPlus size={18} /> Register</>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

// Event Section
const EventSection = ({ content, contactEmail, onUpdate }) => {
  const { token } = useAuth();
  const [showRegistration, setShowRegistration] = useState(false);
  
  const updateField = (field, value) => {
    if (token) onUpdate({ ...content, [field]: value });
  };

  return (
    <section id="summit" className="py-24 px-6 bg-[--secondary]" data-testid="event-section">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16">
          <div className="text-white space-y-6">
            <span className="inline-block bg-white/20 px-4 py-2 rounded-full text-sm">
              <EditableText value={content.section_badge} onChange={(v) => updateField("section_badge", v)} className="text-white" />
            </span>
            
            <h2 className="font-heading text-4xl md:text-5xl font-semibold">
              <EditableText value={content.title} onChange={(v) => updateField("title", v)} className="text-white" />
            </h2>
            
            <p className="text-xl text-white/80">
              <EditableText value={content.description} onChange={(v) => updateField("description", v)} className="text-white/80" />
            </p>
            
            <div className="space-y-4 pt-4">
              <div className="flex items-center gap-4 bg-white/10 rounded-lg p-4">
                <Calendar size={24} />
                <div>
                  <div className="font-semibold"><EditableText value={content.date} onChange={(v) => updateField("date", v)} /></div>
                  <div className="text-white/70"><EditableText value={content.time} onChange={(v) => updateField("time", v)} /></div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 bg-white/10 rounded-lg p-4">
                <MapPin size={24} />
                <div>
                  <div className="font-semibold"><EditableText value={content.venue} onChange={(v) => updateField("venue", v)} /></div>
                  <div className="text-white/70"><EditableText value={content.address} onChange={(v) => updateField("address", v)} /></div>
                </div>
              </div>
              
              <div className="bg-[--accent] text-[--foreground] rounded-lg p-4">
                <div className="font-semibold"><EditableText value={content.registration_text} onChange={(v) => updateField("registration_text", v)} /></div>
                <div className="text-sm opacity-80"><EditableText value={content.registration_note} onChange={(v) => updateField("registration_note", v)} /></div>
              </div>
            </div>
            
            <button 
              onClick={() => setShowRegistration(true)}
              className="btn-primary bg-white text-[--secondary] hover:bg-white/90 inline-flex items-center gap-2"
              data-testid="register-btn"
            >
              <UserPlus size={18} />
              Register Now
            </button>
            <p className="text-white/60 text-sm">Questions? Contact: {contactEmail}</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur rounded-2xl p-8">
            <h3 className="font-heading text-2xl font-semibold text-white mb-6">
              <EditableText value={content.schedule_title} onChange={(v) => updateField("schedule_title", v)} className="text-white" />
            </h3>
            
            <div className="space-y-0">
              {content.schedule_items?.map((item) => (
                <div key={item.id} className="schedule-item text-white border-white/30">
                  <div className="font-mono text-sm text-[--accent]">{item.time}</div>
                  <div className="font-semibold text-lg">{item.title}</div>
                  <div className="text-white/70 text-sm">{item.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <RegistrationModal 
        isOpen={showRegistration} 
        onClose={() => setShowRegistration(false)}
        eventContent={content}
      />
    </section>
  );
};

// Contact Section
const ContactSection = ({ content, contactEmail, onUpdate }) => {
  const { token } = useAuth();
  
  const updateField = (field, value) => {
    if (token) onUpdate({ ...content, [field]: value });
  };

  return (
    <section id="contact" className="py-24 px-6 bg-white" data-testid="contact-section">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="section-badge">
            <EditableText value={content.section_badge} onChange={(v) => updateField("section_badge", v)} />
          </span>
          <h2 className="font-heading text-4xl md:text-5xl font-semibold tracking-tight mt-4">
            <EditableText value={content.title} onChange={(v) => updateField("title", v)} />
          </h2>
          <p className="text-xl text-[--foreground-muted] mt-4 max-w-2xl mx-auto">
            <EditableText value={content.subtitle} onChange={(v) => updateField("subtitle", v)} />
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="card-marketing p-8">
            <h3 className="font-heading text-xl font-semibold mb-4">
              <EditableText value={content.meeting_title} onChange={(v) => updateField("meeting_title", v)} />
            </h3>
            <div className="text-[--foreground-muted] space-y-4 mb-6 whitespace-pre-line">
              <EditableText value={content.meeting_description} onChange={(v) => updateField("meeting_description", v)} multiline />
            </div>
            <div className="space-y-2">
              <a href={`mailto:${contactEmail}`} className="flex items-center gap-2 text-[--primary] hover:underline" data-testid="contact-email-link">
                <Mail size={18} />
                {contactEmail}
              </a>
              <a href={content.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[--primary] hover:underline">
                <ExternalLink size={18} />
                <EditableText value={content.website_url} onChange={(v) => updateField("website_url", v)} />
              </a>
            </div>
          </div>
          
          <div className="card-marketing p-8">
            <h3 className="font-heading text-xl font-semibold mb-4">
              <EditableText value={content.involvement_title} onChange={(v) => updateField("involvement_title", v)} />
            </h3>
            <ul className="space-y-3">
              {content.involvement_items?.map((item, i) => (
                <li key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[--primary]/10 flex items-center justify-center flex-shrink-0">
                    <ChevronRight size={16} className="text-[--primary]" />
                  </div>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

// Footer
const Footer = () => (
  <footer className="py-8 px-6 bg-[--background] border-t border-[--border]">
    <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
      <p className="text-[--foreground-muted] text-sm">
        © 2026 Community Connections Collaborative. All rights reserved.
      </p>
      <a 
        href="https://app.emergent.sh/?utm_source=emergent-badge"
        target="_blank"
        rel="noopener noreferrer"
        className="footer-badge"
      >
        <img src="https://avatars.githubusercontent.com/in/1201222?s=120&u=2686cf91179bbafbc7a71bfbc43004cf9ae1acea&v=4" alt="Emergent" className="w-5 h-5 rounded" />
        Made with Emergent
      </a>
    </div>
  </footer>
);

// Login Page
const LoginPage = () => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(password);
    if (success) {
      toast.success("Logged in successfully!");
      navigate("/");
    } else {
      setError("Invalid password");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[--background] px-6" data-testid="login-page">
      <div className="card-marketing p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-[--primary]/10 flex items-center justify-center mx-auto mb-4">
            <Lock size={28} className="text-[--primary]" />
          </div>
          <h1 className="font-heading text-2xl font-semibold">Admin Login</h1>
          <p className="text-[--foreground-muted] mt-2">Enter your password to access the admin panel</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              data-testid="login-password-input"
            />
          </div>
          
          {error && <p className="text-red-500 text-sm">{error}</p>}
          
          <button type="submit" className="btn-primary w-full" data-testid="login-submit-btn">
            Login
          </button>
        </form>
        
        <p className="text-center text-[--foreground-muted] text-sm mt-6">
          Default password: admin123
        </p>
        
        <Link to="/" className="block text-center text-[--primary] text-sm mt-4 hover:underline">
          ← Back to site
        </Link>
      </div>
    </div>
  );
};

// Admin Dashboard
const AdminDashboard = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({ contact_email: "" });
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [registrations, setRegistrations] = useState([]);
  const [activeTab, setActiveTab] = useState("settings");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchData();
  }, [token, navigate]);

  const fetchData = async () => {
    try {
      const [settingsRes, regRes] = await Promise.all([
        axios.get(`${API}/settings`),
        axios.get(`${API}/registrations?token=${token}`)
      ]);
      setSettings(settingsRes.data);
      setRegistrations(regRes.data.registrations || []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const updateSettings = async () => {
    try {
      await axios.put(`${API}/settings?token=${token}`, {
        contact_email: settings.contact_email,
        new_password: newPassword || null
      });
      toast.success("Settings updated!");
      setNewPassword("");
    } catch (e) {
      toast.error("Update failed");
    }
  };

  const deleteRegistration = async (regId) => {
    if (!window.confirm("Are you sure you want to delete this registration?")) return;
    try {
      await axios.delete(`${API}/registrations/${regId}?token=${token}`);
      setRegistrations(prev => prev.filter(r => r.id !== regId));
      toast.success("Registration deleted");
    } catch (e) {
      toast.error("Failed to delete registration");
    }
  };

  const exportCSV = () => {
    const headers = ["First Name", "Last Name", "Email", "Organization", "Role", "Dietary Restrictions", "Sessions", "Comments", "Registered At"];
    const rows = registrations.map(r => [
      r.first_name,
      r.last_name,
      r.email,
      r.organization || "",
      r.role || "",
      r.dietary_restrictions || "",
      (r.sessions_interested || []).join("; "),
      r.comments || "",
      new Date(r.registered_at).toLocaleString()
    ]);
    
    const csvContent = [headers, ...rows].map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    ).join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `registrations_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported!");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-[--background]" data-testid="admin-dashboard">
      <header className="bg-white border-b border-[--border] px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="font-heading text-xl font-semibold">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <Link to="/" className="btn-ghost text-sm">View Site</Link>
            <button onClick={logout} className="btn-ghost text-sm text-red-500 flex items-center gap-2">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </header>
      
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          <button 
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "settings" ? "bg-[--primary] text-white" : "bg-white border border-[--border] hover:bg-[--background-alt]"
            }`}
            data-testid="tab-settings"
          >
            <Settings size={18} className="inline mr-2" />
            Settings
          </button>
          <button 
            onClick={() => setActiveTab("registrations")}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === "registrations" ? "bg-[--primary] text-white" : "bg-white border border-[--border] hover:bg-[--background-alt]"
            }`}
            data-testid="tab-registrations"
          >
            <ClipboardList size={18} className="inline mr-2" />
            Registrations ({registrations.length})
          </button>
        </div>

        {activeTab === "settings" && (
          <>
            <div className="admin-card p-8 mb-8">
              <h2 className="font-heading text-xl font-semibold mb-6 flex items-center gap-2">
                <Settings size={20} /> Site Settings
              </h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Contact Email</label>
                  <input
                    type="email"
                    value={settings.contact_email}
                    onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                    placeholder="ted@comeconnect.site"
                    data-testid="admin-contact-email-input"
                  />
                  <p className="text-sm text-[--foreground-muted] mt-1">
                    This email will be used for all contact forms and registration links.
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Change Admin Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (leave blank to keep current)"
                    data-testid="admin-new-password-input"
                  />
                </div>
                
                <button onClick={updateSettings} className="btn-primary" data-testid="admin-save-settings-btn">
                  Save Settings
                </button>
              </div>
            </div>
            
            <div className="admin-card p-8">
              <h2 className="font-heading text-xl font-semibold mb-6 flex items-center gap-2">
                <Lightbulb size={20} /> How to Edit Content
              </h2>
              
              <div className="space-y-4 text-[--foreground-muted]">
                <p>
                  <strong className="text-[--foreground]">Inline Editing:</strong> Go to the main site and click the "Edit" button in the header. 
                  When edit mode is active, hover over any text or image to see edit options. Click to edit directly on the page.
                </p>
                <p>
                  <strong className="text-[--foreground]">Adding/Removing Items:</strong> In edit mode, you'll see "Add" buttons at the bottom of 
                  team members and resources sections. Use the trash icon to delete items.
                </p>
                <p>
                  <strong className="text-[--foreground]">Images:</strong> Click on any image in edit mode to either upload a new image or 
                  paste an image URL.
                </p>
              </div>
            </div>
          </>
        )}

        {activeTab === "registrations" && (
          <div className="admin-card p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-xl font-semibold flex items-center gap-2">
                <ClipboardList size={20} /> Event Registrations
              </h2>
              {registrations.length > 0 && (
                <button onClick={exportCSV} className="btn-secondary text-sm flex items-center gap-2" data-testid="export-csv-btn">
                  <Download size={16} /> Export CSV
                </button>
              )}
            </div>

            {registrations.length === 0 ? (
              <div className="text-center py-12 text-[--foreground-muted]">
                <Users size={48} className="mx-auto mb-4 opacity-50" />
                <p>No registrations yet</p>
                <p className="text-sm">Registrations will appear here when people sign up for the summit</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Organization</th>
                      <th>Sessions</th>
                      <th>Registered</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((reg) => (
                      <tr key={reg.id}>
                        <td>
                          <div className="font-medium">{reg.first_name} {reg.last_name}</div>
                          {reg.role && <div className="text-sm text-[--foreground-muted]">{reg.role}</div>}
                        </td>
                        <td>
                          <a href={`mailto:${reg.email}`} className="text-[--primary] hover:underline">{reg.email}</a>
                        </td>
                        <td>{reg.organization || "-"}</td>
                        <td>
                          {reg.sessions_interested?.length > 0 ? (
                            <span className="text-sm">{reg.sessions_interested.length} session(s)</span>
                          ) : "-"}
                        </td>
                        <td className="text-sm text-[--foreground-muted]">
                          {new Date(reg.registered_at).toLocaleDateString()}
                        </td>
                        <td>
                          <button 
                            onClick={() => deleteRegistration(reg.id)}
                            className="text-red-500 hover:text-red-600 p-1"
                            title="Delete registration"
                            data-testid={`delete-reg-${reg.id}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

// Main Home Page
const HomePage = () => {
  const { token } = useAuth();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchContent = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/content/all`);
      setContent(res.data);
    } catch (e) {
      console.error("Failed to fetch content:", e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const updateSection = async (contentType, data) => {
    if (!token) return;
    try {
      await axios.put(`${API}/content/${contentType}?token=${token}`, {
        content_type: contentType,
        data
      });
      setContent(prev => ({ ...prev, [contentType]: data }));
    } catch (e) {
      toast.error("Update failed");
    }
  };

  const addTeamMember = async () => {
    if (!token) return;
    try {
      const res = await axios.post(`${API}/team/member?token=${token}`, {
        name: "New Team Member",
        role: "Role",
        organization: "Organization",
        description: "Description",
        image_url: "",
        order: content.team.members?.length || 0
      });
      setContent(prev => ({
        ...prev,
        team: {
          ...prev.team,
          members: [...(prev.team.members || []), res.data]
        }
      }));
      toast.success("Team member added!");
    } catch (e) {
      toast.error("Failed to add team member");
    }
  };

  const deleteTeamMember = async (memberId) => {
    if (!token) return;
    try {
      await axios.delete(`${API}/team/member/${memberId}?token=${token}`);
      setContent(prev => ({
        ...prev,
        team: {
          ...prev.team,
          members: prev.team.members.filter(m => m.id !== memberId)
        }
      }));
      toast.success("Team member deleted!");
    } catch (e) {
      toast.error("Failed to delete team member");
    }
  };

  const addResource = async () => {
    if (!token) return;
    try {
      const res = await axios.post(`${API}/resources/item?token=${token}`, {
        partner: "Partner Name",
        title: "New Resource",
        description: "Resource description",
        view_link: "https://example.com",
        add_link: ""
      });
      setContent(prev => ({
        ...prev,
        resources: {
          ...prev.resources,
          items: [...(prev.resources.items || []), res.data]
        }
      }));
      toast.success("Resource added!");
    } catch (e) {
      toast.error("Failed to add resource");
    }
  };

  const deleteResource = async (itemId) => {
    if (!token) return;
    try {
      await axios.delete(`${API}/resources/item/${itemId}?token=${token}`);
      setContent(prev => ({
        ...prev,
        resources: {
          ...prev.resources,
          items: prev.resources.items.filter(r => r.id !== itemId)
        }
      }));
      toast.success("Resource deleted!");
    } catch (e) {
      toast.error("Failed to delete resource");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[--background]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[--primary] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[--foreground-muted]">Loading...</p>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[--background]">
        <p className="text-red-500">Failed to load content</p>
      </div>
    );
  }

  return (
    <div className={token ? "edit-mode" : ""} data-testid="home-page">
      <div className="grain-overlay" />
      <Header />
      <HeroSection content={content.hero} onUpdate={(data) => updateSection("hero", data)} />
      <AboutSection content={content.about} onUpdate={(data) => updateSection("about", data)} />
      <MissionSection content={content.mission} onUpdate={(data) => updateSection("mission", data)} />
      <ResourcesSection 
        content={content.resources} 
        onUpdate={(data) => updateSection("resources", data)}
        onAddItem={addResource}
        onDeleteItem={deleteResource}
      />
      <TeamSection 
        content={content.team} 
        onUpdate={(data) => updateSection("team", data)}
        onAddMember={addTeamMember}
        onDeleteMember={deleteTeamMember}
      />
      <EventSection 
        content={content.event} 
        contactEmail={content.settings?.contact_email || "ted@comeconnect.site"}
        onUpdate={(data) => updateSection("event", data)} 
      />
      <ContactSection 
        content={content.contact} 
        contactEmail={content.settings?.contact_email || "ted@comeconnect.site"}
        onUpdate={(data) => updateSection("contact", data)} 
      />
      <Footer />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="bottom-right" richColors />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
